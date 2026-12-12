import { getAddress, type Address } from "viem";
import type { AllowlistedAssetRecord } from "../types/protocol";
import { BASE_SEPOLIA_CONFIG } from "./contracts";

export const TEST_ASSET_DISCLAIMER = "Test asset — not a real stock";

/**
 * Strict protocol allowlist for Base Sepolia (chainId 84532).
 * Assets are identified exclusively by checksummed verified contract address — never ticker alone.
 */
export const ALLOWLISTED_ASSETS: readonly AllowlistedAssetRecord[] = [
  {
    chainId: BASE_SEPOLIA_CONFIG.chainId,
    tokenAddress: getAddress(BASE_SEPOLIA_CONFIG.mockMarkets.mAAPL),
    symbol: "mAAPL",
    displayName: "Mock B20 Apple (Test Asset)",
    decimals: 18,
    verifiedIssuerIdentity: "Base Sepolia Mock B20 (Test asset - not a real stock)",
    b20InterfaceSupport: true,
    multiplierMethodSupport: true,
    oracleFeedAddress: getAddress(BASE_SEPOLIA_CONFIG.mockMarkets.aaplFeed),
    oracleDecimals: 8,
    maxOracleAgeSeconds: 3600,
    priceIncludesMultiplier: true,
    collateralFactorBps: 5500,
    liquidationThresholdBps: 7000,
    liquidationBonusBps: 500,
    concentrationCapBps: 6000,
    volatilityHaircutBps: 0,
    marketEnabled: true,
    sourceUrl: "https://www.base.org/blog/b20-tokenized-stocks-on-base",
    verificationProvenance: "Base Sepolia deployment tx via DeployBaseSepolia.s.sol (mock B20)",
    isTestAsset: true,
    disclaimer: TEST_ASSET_DISCLAIMER,
  },
  {
    chainId: BASE_SEPOLIA_CONFIG.chainId,
    tokenAddress: getAddress(BASE_SEPOLIA_CONFIG.mockMarkets.mNVDA),
    symbol: "mNVDA",
    displayName: "Mock B20 NVIDIA (Test Asset)",
    decimals: 18,
    verifiedIssuerIdentity: "Base Sepolia Mock B20 (Test asset - not a real stock)",
    b20InterfaceSupport: true,
    multiplierMethodSupport: true,
    oracleFeedAddress: getAddress(BASE_SEPOLIA_CONFIG.mockMarkets.nvdaFeed),
    oracleDecimals: 8,
    maxOracleAgeSeconds: 3600,
    priceIncludesMultiplier: true,
    collateralFactorBps: 5000,
    liquidationThresholdBps: 6500,
    liquidationBonusBps: 500,
    concentrationCapBps: 6000,
    volatilityHaircutBps: 0,
    marketEnabled: true,
    sourceUrl: "https://www.base.org/blog/b20-tokenized-stocks-on-base",
    verificationProvenance: "Base Sepolia deployment tx via DeployBaseSepolia.s.sol (mock B20)",
    isTestAsset: true,
    disclaimer: TEST_ASSET_DISCLAIMER,
  },
] as const;

const ASSET_BY_ADDRESS = new Map<string, AllowlistedAssetRecord>(
  ALLOWLISTED_ASSETS.map((a) => [a.tokenAddress.toLowerCase(), a])
);

/**
 * Strict lookup by verified contract address only.
 * Counterfeit tokens reusing a familiar ticker (e.g. "mAAPL" at another address) return undefined.
 */
export function getAllowlistedAssetByAddress(address: Address): AllowlistedAssetRecord | undefined {
  return ASSET_BY_ADDRESS.get(address.toLowerCase());
}

export function isAllowlistedAddress(address: Address): boolean {
  const asset = getAllowlistedAssetByAddress(address);
  return Boolean(asset && asset.marketEnabled);
}
