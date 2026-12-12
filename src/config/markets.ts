import { getAddress, keccak256, stringToBytes, type Hex } from "viem";
import type { MarketDescriptor } from "../types/protocol";
import { BASE_SEPOLIA_CONFIG } from "./contracts";

export const MARKET_IDS = {
  ISOLATED_AAPL: keccak256(stringToBytes("MERGED_ISOLATED_mAAPL_USDC")),
  ISOLATED_NVDA: keccak256(stringToBytes("MERGED_ISOLATED_mNVDA_USDC")),
  ISOLATED_MSFT: keccak256(stringToBytes("MERGED_ISOLATED_mMSFT_USDC")),
  ISOLATED_AMZN: keccak256(stringToBytes("MERGED_ISOLATED_mAMZN_USDC")),
  ISOLATED_TSLA: keccak256(stringToBytes("MERGED_ISOLATED_mTSLA_USDC")),
  ISOLATED_GOOGL: keccak256(stringToBytes("MERGED_ISOLATED_mGOOGL_USDC")),
  PORTFOLIO_B20: keccak256(stringToBytes("MERGED_PORTFOLIO_B20_USDC")),
} as const;

export const BASE_SEPOLIA_MARKETS: readonly MarketDescriptor[] = [
  {
    id: MARKET_IDS.ISOLATED_AAPL,
    key: "isolated-maapl-usdc",
    name: "mAAPL / USDC Isolated",
    marketType: "ISOLATED",
    poolAddress: getAddress(BASE_SEPOLIA_CONFIG.mockMarkets.aaplPool),
    supplyVaultAddress: getAddress(BASE_SEPOLIA_CONFIG.mockMarkets.aaplVault),
    isolatedCollateralAddress: getAddress(BASE_SEPOLIA_CONFIG.mockMarkets.mAAPL),
    supportedCollateralAddresses: [getAddress(BASE_SEPOLIA_CONFIG.mockMarkets.mAAPL)],
    isTestMarket: true,
  },
  {
    id: MARKET_IDS.ISOLATED_NVDA,
    key: "isolated-mnvda-usdc",
    name: "mNVDA / USDC Isolated",
    marketType: "ISOLATED",
    poolAddress: getAddress(BASE_SEPOLIA_CONFIG.mockMarkets.nvdaPool),
    supplyVaultAddress: getAddress(BASE_SEPOLIA_CONFIG.mockMarkets.nvdaVault),
    isolatedCollateralAddress: getAddress(BASE_SEPOLIA_CONFIG.mockMarkets.mNVDA),
    supportedCollateralAddresses: [getAddress(BASE_SEPOLIA_CONFIG.mockMarkets.mNVDA)],
    isTestMarket: true,
  },
  {
    id: MARKET_IDS.ISOLATED_MSFT,
    key: "isolated-mmsft-usdc",
    name: "mMSFT / USDC Isolated",
    marketType: "ISOLATED",
    poolAddress: getAddress(BASE_SEPOLIA_CONFIG.mockMarkets.msftPool),
    supplyVaultAddress: getAddress(BASE_SEPOLIA_CONFIG.mockMarkets.msftVault),
    isolatedCollateralAddress: getAddress(BASE_SEPOLIA_CONFIG.mockMarkets.mMSFT),
    supportedCollateralAddresses: [getAddress(BASE_SEPOLIA_CONFIG.mockMarkets.mMSFT)],
    isTestMarket: true,
  },
  {
    id: MARKET_IDS.ISOLATED_AMZN,
    key: "isolated-mamzn-usdc",
    name: "mAMZN / USDC Isolated",
    marketType: "ISOLATED",
    poolAddress: getAddress(BASE_SEPOLIA_CONFIG.mockMarkets.amznPool),
    supplyVaultAddress: getAddress(BASE_SEPOLIA_CONFIG.mockMarkets.amznVault),
    isolatedCollateralAddress: getAddress(BASE_SEPOLIA_CONFIG.mockMarkets.mAMZN),
    supportedCollateralAddresses: [getAddress(BASE_SEPOLIA_CONFIG.mockMarkets.mAMZN)],
    isTestMarket: true,
  },
  {
    id: MARKET_IDS.ISOLATED_TSLA,
    key: "isolated-mtsla-usdc",
    name: "mTSLA / USDC Isolated",
    marketType: "ISOLATED",
    poolAddress: getAddress(BASE_SEPOLIA_CONFIG.mockMarkets.tslaPool),
    supplyVaultAddress: getAddress(BASE_SEPOLIA_CONFIG.mockMarkets.tslaVault),
    isolatedCollateralAddress: getAddress(BASE_SEPOLIA_CONFIG.mockMarkets.mTSLA),
    supportedCollateralAddresses: [getAddress(BASE_SEPOLIA_CONFIG.mockMarkets.mTSLA)],
    isTestMarket: true,
  },
  {
    id: MARKET_IDS.ISOLATED_GOOGL,
    key: "isolated-mgoogl-usdc",
    name: "mGOOGL / USDC Isolated",
    marketType: "ISOLATED",
    poolAddress: getAddress(BASE_SEPOLIA_CONFIG.mockMarkets.googlPool),
    supplyVaultAddress: getAddress(BASE_SEPOLIA_CONFIG.mockMarkets.googlVault),
    isolatedCollateralAddress: getAddress(BASE_SEPOLIA_CONFIG.mockMarkets.mGOOGL),
    supportedCollateralAddresses: [getAddress(BASE_SEPOLIA_CONFIG.mockMarkets.mGOOGL)],
    isTestMarket: true,
  },
  {
    id: MARKET_IDS.PORTFOLIO_B20,
    key: "portfolio-b20-usdc",
    name: "B20 Unified Portfolio / USDC",
    marketType: "PORTFOLIO",
    poolAddress: getAddress(BASE_SEPOLIA_CONFIG.mockMarkets.portfolioPool),
    supplyVaultAddress: getAddress(BASE_SEPOLIA_CONFIG.mockMarkets.portfolioVault),
    isolatedCollateralAddress: null,
    supportedCollateralAddresses: [
      getAddress(BASE_SEPOLIA_CONFIG.mockMarkets.mAAPL),
      getAddress(BASE_SEPOLIA_CONFIG.mockMarkets.mNVDA),
      getAddress(BASE_SEPOLIA_CONFIG.mockMarkets.mMSFT),
      getAddress(BASE_SEPOLIA_CONFIG.mockMarkets.mAMZN),
      getAddress(BASE_SEPOLIA_CONFIG.mockMarkets.mTSLA),
      getAddress(BASE_SEPOLIA_CONFIG.mockMarkets.mGOOGL),
    ],
    isTestMarket: true,
  },
] as const;

export function getMarketById(marketId: Hex): MarketDescriptor | undefined {
  return BASE_SEPOLIA_MARKETS.find((m) => m.id.toLowerCase() === marketId.toLowerCase());
}

export function getMarketByKey(key: string): MarketDescriptor | undefined {
  return BASE_SEPOLIA_MARKETS.find((m) => m.key === key);
}
