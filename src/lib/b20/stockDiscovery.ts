import { getAddress, isAddress, type Address } from "viem";
import { z } from "zod";
import { ALLOWLISTED_ASSETS, getAllowlistedAssetByAddress } from "../../config/assets";
import { BASE_SEPOLIA_CHAIN_ID, type MergedPublicClient } from "../../config/chains";
import { BASE_SEPOLIA_CONFIG } from "../../config/contracts";
import type { AllowlistedAssetRecord, OracleHealthStatus } from "../../types/protocol";
import { MarketRegistryAbi } from "../contracts/abis";
import { readB20TokenSnapshot } from "./b20Adapter";
import { readOracleSnapshot } from "../oracle/oracleService";

export interface DiscoveryCandidate {
  chainId: number;
  tokenAddress: Address;
  symbol: string;
  displayName?: string;
  issuerIdentity?: string;
  source: "ALLOWLIST_CONFIG" | "BASE_TOKENIZED_STOCKS_API";
}

export interface AssetVerificationChecks {
  chainMatches: boolean;
  inProtocolAllowlist: boolean;
  contractDeployed: boolean;
  b20InterfaceVerified: boolean;
  onchainRegistryAllowlisted: boolean;
  oracleHealthy: boolean;
  manualAdminEnabled: boolean;
}

export interface AssetVerificationReport {
  candidate: DiscoveryCandidate;
  accepted: boolean;
  rejectionReasons: string[];
  checks: AssetVerificationChecks;
  allowlistRecord?: AllowlistedAssetRecord;
  oracleStatus?: OracleHealthStatus;
  onchainMultiplierWad?: bigint;
  isTestAsset: boolean;
  disclaimer: string | null;
}

const apiCandidateSchema = z.object({
  chainId: z.number().int(),
  address: z.string().refine((v): v is Address => isAddress(v), "Invalid address"),
  symbol: z.string().min(1),
  name: z.string().optional(),
  issuer: z.string().optional(),
});

const apiResponseSchema = z.union([
  z.array(apiCandidateSchema),
  z.object({ tokens: z.array(apiCandidateSchema) }),
]);

/**
 * Step 1 of Section 14 discovery workflow:
 * Optionally queries the configured official Base Tokenized Stocks API URL.
 * Never invents an endpoint and NEVER blindly trusts returned tokens without allowlist verification.
 */
export async function fetchOfficialApiCandidates(
  apiUrl: string | undefined = process.env.BASE_TOKENIZED_STOCKS_API_URL
): Promise<{ candidates: DiscoveryCandidate[]; apiConfigured: boolean; error?: string }> {
  if (!apiUrl || apiUrl.trim() === "") {
    return { candidates: [], apiConfigured: false };
  }

  try {
    const res = await fetch(apiUrl, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) {
      return { candidates: [], apiConfigured: true, error: `API returned HTTP ${res.status}` };
    }
    const json = await res.json();
    const parsed = apiResponseSchema.parse(json);
    const list = Array.isArray(parsed) ? parsed : parsed.tokens;

    return {
      apiConfigured: true,
      candidates: list.map((item) => ({
        chainId: item.chainId,
        tokenAddress: getAddress(item.address),
        symbol: item.symbol,
        displayName: item.name,
        issuerIdentity: item.issuer,
        source: "BASE_TOKENIZED_STOCKS_API",
      })),
    };
  } catch (err) {
    return {
      candidates: [],
      apiConfigured: true,
      error: err instanceof Error ? err.message : "Unknown discovery API error",
    };
  }
}

/**
 * Runs the strict 7-step allowlist & onchain verification check for a candidate token.
 * Rejects counterfeit tokens reusing a familiar ticker (e.g. "mAAPL" at a different address).
 */
export async function verifyCandidateAsset(
  client: MergedPublicClient,
  candidate: DiscoveryCandidate
): Promise<AssetVerificationReport> {
  const rejectionReasons: string[] = [];

  const chainMatches = candidate.chainId === BASE_SEPOLIA_CHAIN_ID;
  if (!chainMatches) {
    rejectionReasons.push(`Wrong chainId ${candidate.chainId} (expected Base Sepolia ${BASE_SEPOLIA_CHAIN_ID})`);
  }

  // Strict contract-address allowlist check (NEVER ticker-only matching)
  const allowlistRecord = getAllowlistedAssetByAddress(candidate.tokenAddress);
  const inProtocolAllowlist = Boolean(allowlistRecord);
  if (!inProtocolAllowlist) {
    rejectionReasons.push(
      `Contract address ${candidate.tokenAddress} (symbol: ${candidate.symbol}) is not in protocol allowlist`
    );
  }

  const manualAdminEnabled = Boolean(allowlistRecord?.marketEnabled);
  if (inProtocolAllowlist && !manualAdminEnabled) {
    rejectionReasons.push("Asset is pending manual admin review (marketEnabled=false)");
  }

  let contractDeployed = false;
  let b20InterfaceVerified = false;
  let onchainRegistryAllowlisted = false;
  let oracleHealthy = false;
  let oracleStatus: OracleHealthStatus | undefined;
  let onchainMultiplierWad: bigint | undefined;
  let isTestAsset = allowlistRecord?.isTestAsset ?? false;
  let disclaimer: string | null = allowlistRecord?.disclaimer ?? null;

  if (chainMatches) {
    const code = await client.getCode({ address: candidate.tokenAddress });
    contractDeployed = Boolean(code && code !== "0x");
    if (!contractDeployed) {
      rejectionReasons.push(`No bytecode found at ${candidate.tokenAddress} on Base Sepolia`);
    }

    if (contractDeployed) {
      const b20 = await readB20TokenSnapshot(client, candidate.tokenAddress);
      b20InterfaceVerified = b20.isB20Compliant;
      onchainMultiplierWad = b20.multiplierWad;
      if (b20.isTestAsset) isTestAsset = true;
      if (b20.disclaimer) disclaimer = b20.disclaimer;
      if (!b20InterfaceVerified) {
        rejectionReasons.push("Token does not satisfy B20 multiplier / toScaledBalance interface");
      }

      const registryCfg = await client.readContract({
        address: BASE_SEPOLIA_CONFIG.contracts.marketRegistry,
        abi: MarketRegistryAbi,
        functionName: "getAssetConfig",
        args: [candidate.tokenAddress],
      });
      onchainRegistryAllowlisted = registryCfg.allowlisted && !registryCfg.paused;
      if (!registryCfg.allowlisted) {
        rejectionReasons.push("Token is not allowlisted onchain in MarketRegistry");
      } else if (registryCfg.paused) {
        rejectionReasons.push("Token is currently paused onchain in MarketRegistry");
      }

      const oracle = await readOracleSnapshot(client, candidate.tokenAddress);
      oracleStatus = oracle.status;
      oracleHealthy = oracle.valid && oracle.status === "HEALTHY";
      if (!oracleHealthy) {
        rejectionReasons.push(`Oracle is not healthy (status=${oracle.status})`);
      }
    }
  }

  const checks: AssetVerificationChecks = {
    chainMatches,
    inProtocolAllowlist,
    contractDeployed,
    b20InterfaceVerified,
    onchainRegistryAllowlisted,
    oracleHealthy,
    manualAdminEnabled,
  };

  const accepted = Object.values(checks).every(Boolean);

  return {
    candidate,
    accepted,
    rejectionReasons,
    checks,
    allowlistRecord,
    oracleStatus,
    onchainMultiplierWad,
    isTestAsset,
    disclaimer,
  };
}

/**
 * Discovers and verifies all configured Base Sepolia allowlisted B20 assets onchain.
 */
export async function verifyAllowlistedAssets(client: MergedPublicClient): Promise<AssetVerificationReport[]> {
  const candidates: DiscoveryCandidate[] = ALLOWLISTED_ASSETS.map((a) => ({
    chainId: a.chainId,
    tokenAddress: a.tokenAddress,
    symbol: a.symbol,
    displayName: a.displayName,
    issuerIdentity: a.verifiedIssuerIdentity,
    source: "ALLOWLIST_CONFIG",
  }));

  return Promise.all(candidates.map((c) => verifyCandidateAsset(client, c)));
}
