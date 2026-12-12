import type { Address, Hash, Hex } from "viem";

export type MarketType = "ISOLATED" | "PORTFOLIO";

export type OracleHealthStatus =
  | "HEALTHY"
  | "STALE"
  | "SEQUENCER_DOWN"
  | "PAUSED"
  | "CORPORATE_ACTION_HALTED"
  | "INVALID_PRICE"
  | "UNCONFIGURED";

/**
 * Section 14 strict asset registry record.
 * Every collateral asset is identified by verified contract address, NEVER ticker alone.
 */
export interface AllowlistedAssetRecord {
  chainId: number;
  tokenAddress: Address;
  symbol: string;
  displayName: string;
  decimals: number;
  verifiedIssuerIdentity: string;
  b20InterfaceSupport: boolean;
  multiplierMethodSupport: boolean;
  oracleFeedAddress: Address;
  oracleDecimals: number;
  maxOracleAgeSeconds: number;
  priceIncludesMultiplier: boolean;
  collateralFactorBps: number;
  liquidationThresholdBps: number;
  liquidationBonusBps: number;
  concentrationCapBps: number;
  volatilityHaircutBps: number;
  marketEnabled: boolean;
  sourceUrl: string;
  verificationProvenance: string;
  isTestAsset: boolean;
  disclaimer: string;
}

export interface MarketDescriptor {
  id: Hex;
  key: string;
  name: string;
  marketType: MarketType;
  poolAddress: Address;
  supplyVaultAddress: Address;
  isolatedCollateralAddress: Address | null;
  supportedCollateralAddresses: Address[];
  isTestMarket: boolean;
}

export interface B20TokenSnapshot {
  address: Address;
  symbol: string;
  name: string;
  decimals: number;
  multiplierWad: bigint;
  isB20Compliant: boolean;
  isTestAsset: boolean;
  disclaimer: string | null;
  transfersPaused: boolean;
}

export interface B20UserBalance {
  tokenAddress: Address;
  rawBalance: bigint;
  scaledBalance: bigint;
  multiplierWad: bigint;
  decimals: number;
}

export interface OraclePriceSnapshot {
  tokenAddress: Address;
  feedAddress: Address;
  price: bigint;
  decimals: number;
  updatedAt: bigint;
  ageSeconds: bigint;
  maxAgeSeconds: bigint;
  valid: boolean;
  status: OracleHealthStatus;
  sequencerUp: boolean;
  oraclePaused: boolean;
  corporateActionHalted: boolean;
  priceIncludesMultiplier: boolean;
  sourceId: Hex;
}

export interface MarketSnapshot {
  descriptor: MarketDescriptor;
  active: boolean;
  borrowPaused: boolean;
  withdrawPaused: boolean;
  supplyCap: bigint;
  borrowCap: bigint;
  closeFactorBps: number;
  reserveFactorBps: number;
  totalCash: bigint;
  totalBorrows: bigint;
  totalReserves: bigint;
  totalSupplierAssets: bigint;
  availableLiquidity: bigint;
  utilizationRay: bigint;
  borrowAprRay: bigint;
  supplyAprRay: bigint;
  estimatedSupplyApyRay: bigint;
  borrowIndexRay: bigint;
  lastAccrualTimestamp: bigint;
  oracles: Record<Address, OraclePriceSnapshot>;
}

export interface CollateralHoldingSnapshot {
  tokenAddress: Address;
  symbol: string;
  displayName: string;
  rawAmount: bigint;
  scaledAmount: bigint;
  multiplierWad: bigint;
  usdValueWad: bigint;
  oracleValid: boolean;
  oracleStatus: OracleHealthStatus;
  oracleUpdatedAt: bigint;
  collateralFactorBps: number;
  liquidationThresholdBps: number;
  concentrationCapBps: number;
  isTestAsset: boolean;
  disclaimer: string;
}

export interface UserPositionSnapshot {
  marketId: Hex;
  marketType: MarketType;
  user: Address;
  scaledDebt: bigint;
  debtAssets: bigint;
  debtValueUsdWad: bigint;
  collateralValueUsdWad: bigint;
  borrowPowerUsdWad: bigint;
  liquidationPowerUsdWad: bigint;
  healthFactorWad: bigint;
  currentLtvBps: number;
  maxBorrowAssets: bigint;
  oracleValid: boolean;
  holdings: CollateralHoldingSnapshot[];
}

export interface SupplierPositionSnapshot {
  marketId: Hex;
  vaultAddress: Address;
  user: Address;
  shareBalance: bigint;
  underlyingClaimAssets: bigint;
  maxWithdrawableAssets: bigint;
  poolAvailableLiquidity: bigint;
  liquidityConstrained: boolean;
}

export type ActivityEventType =
  | "SUPPLY"
  | "WITHDRAW"
  | "COLLATERAL_DEPOSITED"
  | "COLLATERAL_WITHDRAWN"
  | "BORROW"
  | "REPAY"
  | "LIQUIDATION";

export interface ProtocolActivityEvent {
  type: ActivityEventType;
  marketId: Hex;
  actor: Address;
  tokenAddress?: Address;
  amount: bigint;
  blockNumber: bigint;
  transactionHash: Hash;
  explorerUrl: string;
  logIndex: number;
}
