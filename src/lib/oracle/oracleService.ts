import type { Address } from "viem";
import type { MergedPublicClient } from "../../config/chains";
import { BASE_SEPOLIA_CONFIG } from "../../config/contracts";
import type { OracleHealthStatus, OraclePriceSnapshot } from "../../types/protocol";
import { OracleAdapterAbi } from "../contracts/abis";

/**
 * Pure classification of oracle health matching OracleAdapter.sol fail-safe rules.
 */
export function classifyOracleStatus(params: {
  configured: boolean;
  oraclePaused: boolean;
  corporateActionHalted: boolean;
  sequencerUp: boolean;
  price: bigint;
  updatedAt: bigint;
  nowSeconds: bigint;
  maxAgeSeconds: bigint;
  validOnchain: boolean;
}): OracleHealthStatus {
  if (!params.configured) return "UNCONFIGURED";
  if (params.corporateActionHalted) return "CORPORATE_ACTION_HALTED";
  if (params.oraclePaused) return "PAUSED";
  if (!params.sequencerUp) return "SEQUENCER_DOWN";
  if (params.price <= 0n || params.updatedAt === 0n) return "INVALID_PRICE";
  if (params.nowSeconds > params.updatedAt && params.nowSeconds - params.updatedAt > params.maxAgeSeconds) {
    return "STALE";
  }
  return params.validOnchain ? "HEALTHY" : "INVALID_PRICE";
}

/**
 * Offchain display reader for onchain OracleAdapter state.
 * NOTE: Onchain OracleAdapter remains the sole authoritative source of truth for borrowing & liquidation.
 */
export async function readOracleSnapshot(
  client: MergedPublicClient,
  tokenAddress: Address,
  nowSeconds?: bigint
): Promise<OraclePriceSnapshot> {
  const oracleAdapter = BASE_SEPOLIA_CONFIG.contracts.oracleAdapter;

  const [priceData, feedConfig, sequencerUp, block] = await Promise.all([
    client.readContract({
      address: oracleAdapter,
      abi: OracleAdapterAbi,
      functionName: "getPrice",
      args: [tokenAddress],
    }),
    client.readContract({
      address: oracleAdapter,
      abi: OracleAdapterAbi,
      functionName: "getFeedConfig",
      args: [tokenAddress],
    }),
    client.readContract({
      address: oracleAdapter,
      abi: OracleAdapterAbi,
      functionName: "isSequencerUp",
    }),
    nowSeconds === undefined ? client.getBlock({ blockTag: "latest" }) : Promise.resolve(null),
  ]);

  const currentTs = nowSeconds ?? block!.timestamp;
  const ageSeconds =
    priceData.updatedAt > 0n && currentTs >= priceData.updatedAt ? currentTs - priceData.updatedAt : 0n;

  const status = classifyOracleStatus({
    configured: feedConfig.configured,
    oraclePaused: feedConfig.oraclePaused,
    corporateActionHalted: feedConfig.corporateActionHalted,
    sequencerUp,
    price: priceData.price,
    updatedAt: priceData.updatedAt,
    nowSeconds: currentTs,
    maxAgeSeconds: feedConfig.maxAge,
    validOnchain: priceData.valid,
  });

  return {
    tokenAddress,
    feedAddress: feedConfig.feed,
    price: priceData.price,
    decimals: Number(priceData.decimals),
    updatedAt: priceData.updatedAt,
    ageSeconds,
    maxAgeSeconds: feedConfig.maxAge,
    valid: priceData.valid,
    status,
    sequencerUp,
    oraclePaused: feedConfig.oraclePaused,
    corporateActionHalted: feedConfig.corporateActionHalted,
    priceIncludesMultiplier: priceData.priceIncludesMultiplier,
    sourceId: priceData.sourceId,
  };
}

export async function readOnchainCollateralValueUsd(
  client: MergedPublicClient,
  tokenAddress: Address,
  rawAmount: bigint
): Promise<{ valueUsdWad: bigint; valid: boolean; updatedAt: bigint }> {
  const [valueUsdWad, valid, updatedAt] = await client.readContract({
    address: BASE_SEPOLIA_CONFIG.contracts.oracleAdapter,
    abi: OracleAdapterAbi,
    functionName: "getCollateralValueUsd",
    args: [tokenAddress, rawAmount],
  });

  return { valueUsdWad, valid, updatedAt };
}
