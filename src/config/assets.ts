import { getAddress, type Address } from "viem";
import type { AllowlistedAssetRecord } from "../types/protocol";
import { BASE_SEPOLIA_CONFIG } from "./contracts";

export const TEST_ASSET_DISCLAIMER = "Test asset, not a real stock";

/**
 * Strict protocol allowlist for Base Sepolia (chainId 84532).
 * Assets are identified exclusively by checksummed verified contract address — never ticker alone.
 */
export const ALLOWLISTED_ASSETS: readonly AllowlistedAssetRecord[] = [
  {
    chainId: BASE_SEPOLIA_CONFIG.chainId,
    tokenAddress: getAddress(BASE_SEPOLIA_CONFIG.mockMarkets.mAAPL),
    symbol: "mAAPL",
    displayName: "Apple B20 (mAAPL)",
    decimals: 18,
    verifiedIssuerIdentity: "Base Sepolia Mock B20 (Test asset - not a real stock)",
    b20InterfaceSupport: true,
    multiplierMethodSupport: true,
    oracleFeedAddress: getAddress(BASE_SEPOLIA_CONFIG.mockMarkets.aaplFeed),
    oracleDecimals: 8,
    maxOracleAgeSeconds: 2592000,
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
    displayName: "NVIDIA B20 (mNVDA)",
    decimals: 18,
    verifiedIssuerIdentity: "Base Sepolia Mock B20 (Test asset - not a real stock)",
    b20InterfaceSupport: true,
    multiplierMethodSupport: true,
    oracleFeedAddress: getAddress(BASE_SEPOLIA_CONFIG.mockMarkets.nvdaFeed),
    oracleDecimals: 8,
    maxOracleAgeSeconds: 2592000,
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
  {
    chainId: BASE_SEPOLIA_CONFIG.chainId,
    tokenAddress: getAddress(BASE_SEPOLIA_CONFIG.mockMarkets.mMSFT),
    symbol: "mMSFT",
    displayName: "Microsoft B20 (mMSFT)",
    decimals: 18,
    verifiedIssuerIdentity: "Base Sepolia Mock B20 (Test asset - not a real stock)",
    b20InterfaceSupport: true,
    multiplierMethodSupport: true,
    oracleFeedAddress: getAddress(BASE_SEPOLIA_CONFIG.mockMarkets.msftFeed),
    oracleDecimals: 8,
    maxOracleAgeSeconds: 2592000,
    priceIncludesMultiplier: true,
    collateralFactorBps: 5500,
    liquidationThresholdBps: 7000,
    liquidationBonusBps: 500,
    concentrationCapBps: 6000,
    volatilityHaircutBps: 0,
    marketEnabled: true,
    sourceUrl: "https://www.base.org/blog/b20-tokenized-stocks-on-base",
    verificationProvenance: "Base Sepolia deployment tx via ExpandMarketsBaseSepolia.s.sol (mock B20)",
    isTestAsset: true,
    disclaimer: TEST_ASSET_DISCLAIMER,
  },
  {
    chainId: BASE_SEPOLIA_CONFIG.chainId,
    tokenAddress: getAddress(BASE_SEPOLIA_CONFIG.mockMarkets.mAMZN),
    symbol: "mAMZN",
    displayName: "Amazon B20 (mAMZN)",
    decimals: 18,
    verifiedIssuerIdentity: "Base Sepolia Mock B20 (Test asset - not a real stock)",
    b20InterfaceSupport: true,
    multiplierMethodSupport: true,
    oracleFeedAddress: getAddress(BASE_SEPOLIA_CONFIG.mockMarkets.amznFeed),
    oracleDecimals: 8,
    maxOracleAgeSeconds: 2592000,
    priceIncludesMultiplier: true,
    collateralFactorBps: 5000,
    liquidationThresholdBps: 6500,
    liquidationBonusBps: 500,
    concentrationCapBps: 6000,
    volatilityHaircutBps: 0,
    marketEnabled: true,
    sourceUrl: "https://www.base.org/blog/b20-tokenized-stocks-on-base",
    verificationProvenance: "Base Sepolia deployment tx via ExpandMarketsBaseSepolia.s.sol (mock B20)",
    isTestAsset: true,
    disclaimer: TEST_ASSET_DISCLAIMER,
  },
  {
    chainId: BASE_SEPOLIA_CONFIG.chainId,
    tokenAddress: getAddress(BASE_SEPOLIA_CONFIG.mockMarkets.mTSLA),
    symbol: "mTSLA",
    displayName: "Tesla B20 (mTSLA)",
    decimals: 18,
    verifiedIssuerIdentity: "Base Sepolia Mock B20 (Test asset - not a real stock)",
    b20InterfaceSupport: true,
    multiplierMethodSupport: true,
    oracleFeedAddress: getAddress(BASE_SEPOLIA_CONFIG.mockMarkets.tslaFeed),
    oracleDecimals: 8,
    maxOracleAgeSeconds: 2592000,
    priceIncludesMultiplier: true,
    collateralFactorBps: 4500,
    liquidationThresholdBps: 6000,
    liquidationBonusBps: 700,
    concentrationCapBps: 6000,
    volatilityHaircutBps: 0,
    marketEnabled: true,
    sourceUrl: "https://www.base.org/blog/b20-tokenized-stocks-on-base",
    verificationProvenance: "Base Sepolia deployment tx via ExpandMarketsBaseSepolia.s.sol (mock B20)",
    isTestAsset: true,
    disclaimer: TEST_ASSET_DISCLAIMER,
  },
  {
    chainId: BASE_SEPOLIA_CONFIG.chainId,
    tokenAddress: getAddress(BASE_SEPOLIA_CONFIG.mockMarkets.mGOOGL),
    symbol: "mGOOGL",
    displayName: "Alphabet Google B20 (mGOOGL)",
    decimals: 18,
    verifiedIssuerIdentity: "Base Sepolia Mock B20 (Test asset - not a real stock)",
    b20InterfaceSupport: true,
    multiplierMethodSupport: true,
    oracleFeedAddress: getAddress(BASE_SEPOLIA_CONFIG.mockMarkets.googlFeed),
    oracleDecimals: 8,
    maxOracleAgeSeconds: 2592000,
    priceIncludesMultiplier: true,
    collateralFactorBps: 5500,
    liquidationThresholdBps: 7000,
    liquidationBonusBps: 500,
    concentrationCapBps: 6000,
    volatilityHaircutBps: 0,
    marketEnabled: true,
    sourceUrl: "https://www.base.org/blog/b20-tokenized-stocks-on-base",
    verificationProvenance: "Base Sepolia deployment tx via ExpandMarketsBaseSepolia.s.sol (mock B20)",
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
