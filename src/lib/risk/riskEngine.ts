import type { MarketType } from "../../types/protocol";

export const WAD = 10n ** 18n;
export const RAY = 10n ** 27n;
export const BPS = 10_000n;
export const SECONDS_PER_YEAR = 31_536_000n;
export const MAX_UINT256 = (1n << 256n) - 1n;
export const USDC_DECIMALS = 6;
export const DUST_DEBT_THRESHOLD = 10_000_000n; // 10 USDC

export interface InterestRateParams {
  baseRatePerYearRay: bigint;
  optimalUtilizationRay: bigint;
  slope1PerYearRay: bigint;
  slope2PerYearRay: bigint;
}

export const DEFAULT_SIMULATION_RATE_PARAMS: InterestRateParams = {
  baseRatePerYearRay: 20_000_000_000_000_000_000_000_000n, // 2%
  optimalUtilizationRay: 800_000_000_000_000_000_000_000_000n, // 80%
  slope1PerYearRay: 80_000_000_000_000_000_000_000_000n, // 8%
  slope2PerYearRay: 360_000_000_000_000_000_000_000_000n, // 36%
};

export function mulDivDown(a: bigint, b: bigint, denom: bigint): bigint {
  return (a * b) / denom;
}

export function mulDivUp(a: bigint, b: bigint, denom: bigint): bigint {
  const prod = a * b;
  if (prod === 0n) return 0n;
  return (prod + denom - 1n) / denom;
}

export function toWad(amount: bigint, tokenDecimals: number): bigint {
  if (tokenDecimals === 18) return amount;
  if (tokenDecimals < 18) return amount * 10n ** BigInt(18 - tokenDecimals);
  return amount / 10n ** BigInt(tokenDecimals - 18);
}

export function fromWadDown(wadAmount: bigint, tokenDecimals: number): bigint {
  if (tokenDecimals === 18) return wadAmount;
  if (tokenDecimals < 18) return wadAmount / 10n ** BigInt(18 - tokenDecimals);
  return wadAmount * 10n ** BigInt(tokenDecimals - 18);
}

export function bpsMulDown(a: bigint, bps: number | bigint): bigint {
  return mulDivDown(a, BigInt(bps), BPS);
}

export function wadMulDown(a: bigint, b: bigint): bigint {
  return mulDivDown(a, b, WAD);
}

export function wadDivDown(a: bigint, b: bigint): bigint {
  return mulDivDown(a, WAD, b);
}

export function rayMulDown(a: bigint, b: bigint): bigint {
  return mulDivDown(a, b, RAY);
}

export function rayDivDown(a: bigint, b: bigint): bigint {
  return mulDivDown(a, RAY, b);
}

/**
 * Exact BigInt mirror of InterestRateModel.getUtilization.
 */
export function calculateUtilizationRay(
  totalCash: bigint,
  totalBorrows: bigint,
  totalReserves: bigint
): bigint {
  if (totalBorrows === 0n) return 0n;
  const grossAssets = totalCash + totalBorrows;
  if (grossAssets <= totalReserves) return RAY;
  const totalSupply = grossAssets - totalReserves;
  const u = rayDivDown(totalBorrows, totalSupply);
  return u > RAY ? RAY : u;
}

/**
 * Exact BigInt mirror of InterestRateModel.getBorrowRatePerYear.
 */
export function calculateBorrowRatePerYearRay(
  utilizationRay: bigint,
  params: InterestRateParams = DEFAULT_SIMULATION_RATE_PARAMS
): bigint {
  const u = utilizationRay > RAY ? RAY : utilizationRay;
  if (u <= params.optimalUtilizationRay) {
    return (
      params.baseRatePerYearRay +
      rayMulDown(params.slope1PerYearRay, rayDivDown(u, params.optimalUtilizationRay))
    );
  }
  const excess = u - params.optimalUtilizationRay;
  const maxExcess = RAY - params.optimalUtilizationRay;
  return (
    params.baseRatePerYearRay +
    params.slope1PerYearRay +
    rayMulDown(params.slope2PerYearRay, rayDivDown(excess, maxExcess))
  );
}

/**
 * Exact BigInt mirror of InterestRateModel.getSupplyRatePerYear (simple APR, NOT compounded APY).
 */
export function calculateSupplyAprRay(
  utilizationRay: bigint,
  reserveFactorBps: number,
  params: InterestRateParams = DEFAULT_SIMULATION_RATE_PARAMS
): bigint {
  if (reserveFactorBps >= Number(BPS)) return 0n;
  const borrowApr = calculateBorrowRatePerYearRay(utilizationRay, params);
  const rateToPool = bpsMulDown(borrowApr, Number(BPS) - reserveFactorBps);
  return rayMulDown(rateToPool, utilizationRay);
}

/**
 * Estimates compounded APY from a simple annual APR (daily compounding approximation for UI display only).
 * Blueprint Section 6.2: APR is not APY; always label honestly.
 */
export function estimateCompoundedApyRay(aprRay: bigint, compoundsPerYear = 365): bigint {
  if (aprRay === 0n) return 0n;
  const aprFloat = Number(aprRay) / 1e27;
  const apyFloat = Math.pow(1 + aprFloat / compoundsPerYear, compoundsPerYear) - 1;
  return BigInt(Math.floor(apyFloat * 1e27));
}

/**
 * Exact mirror of OracleAdapter.getCollateralValueUsd (prevents B20 multiplier double-counting).
 */
export function calculateCollateralValueUsdWad(input: {
  rawAmount: bigint;
  tokenDecimals: number;
  price: bigint;
  priceDecimals: number;
  isB20: boolean;
  priceIncludesMultiplier: boolean;
  multiplierWad: bigint;
}): bigint {
  if (input.rawAmount === 0n || input.price <= 0n) return 0n;
  const effectiveAmount =
    input.isB20 && !input.priceIncludesMultiplier
      ? wadMulDown(input.rawAmount, input.multiplierWad)
      : input.rawAmount;
  const effectiveWad = toWad(effectiveAmount, input.tokenDecimals);
  const priceWad = toWad(input.price, input.priceDecimals);
  return wadMulDown(effectiveWad, priceWad);
}

export interface CollateralAssetRiskInput {
  tokenAddress: string;
  rawAmount: bigint;
  tokenDecimals: number;
  price: bigint;
  priceDecimals: number;
  oracleValid: boolean;
  assetPaused: boolean;
  isB20: boolean;
  priceIncludesMultiplier: boolean;
  multiplierWad: bigint;
  collateralFactorBps: number;
  liquidationThresholdBps: number;
  concentrationCapBps: number;
  volatilityHaircutBps: number;
}

export interface PositionRiskPreview {
  collateralValueUsdWad: bigint;
  borrowPowerUsdWad: bigint;
  liquidationPowerUsdWad: bigint;
  debtAssets: bigint;
  debtValueUsdWad: bigint;
  healthFactorWad: bigint;
  currentLtvBps: number;
  maxBorrowAssets: bigint;
  oracleValid: boolean;
  anyHeldAssetPaused: boolean;
  canBorrow: boolean;
}

/**
 * Exact BigInt mirror of PositionManager._evaluateCollateral + getPositionSummary
 * for both ISOLATED and PORTFOLIO markets.
 */
export function previewPositionRisk(params: {
  marketType: MarketType;
  holdings: CollateralAssetRiskInput[];
  debtAssets: bigint;
  availablePoolLiquidity: bigint;
  borrowCap: bigint;
  totalPoolBorrows: bigint;
  borrowPaused: boolean;
  debtDecimals?: number;
}): PositionRiskPreview {
  const debtDecimals = params.debtDecimals ?? USDC_DECIMALS;
  const debtValueUsdWad = toWad(params.debtAssets, debtDecimals);

  let oracleValid = true;
  let anyHeldAssetPaused = false;
  let totalCollateralUsdWad = 0n;
  let borrowPowerUsdWad = 0n;
  let liquidationPowerUsdWad = 0n;

  if (params.marketType === "ISOLATED") {
    const asset = params.holdings[0];
    if (asset && asset.rawAmount > 0n) {
      if (asset.assetPaused) anyHeldAssetPaused = true;
      if (!asset.oracleValid) {
        oracleValid = false;
      } else {
        const valUsd = calculateCollateralValueUsdWad(asset);
        const effectiveVal = bpsMulDown(valUsd, Number(BPS) - asset.volatilityHaircutBps);
        totalCollateralUsdWad = effectiveVal;
        borrowPowerUsdWad = bpsMulDown(effectiveVal, asset.collateralFactorBps);
        liquidationPowerUsdWad = bpsMulDown(effectiveVal, asset.liquidationThresholdBps);
      }
    }
  } else {
    const effectiveVals: bigint[] = [];
    for (const h of params.holdings) {
      if (h.rawAmount === 0n) {
        effectiveVals.push(0n);
        continue;
      }
      if (h.assetPaused) anyHeldAssetPaused = true;
      if (!h.oracleValid) {
        oracleValid = false;
        effectiveVals.push(0n);
        continue;
      }
      const valUsd = calculateCollateralValueUsdWad(h);
      const effectiveVal = bpsMulDown(valUsd, Number(BPS) - h.volatilityHaircutBps);
      effectiveVals.push(effectiveVal);
      totalCollateralUsdWad += effectiveVal;
    }

    if (!oracleValid) {
      totalCollateralUsdWad = 0n;
      borrowPowerUsdWad = 0n;
      liquidationPowerUsdWad = 0n;
    } else {
      for (let i = 0; i < params.holdings.length; i++) {
        const ev = effectiveVals[i] ?? 0n;
        if (ev === 0n) continue;
        const h = params.holdings[i]!;
        const maxEligible = bpsMulDown(totalCollateralUsdWad, h.concentrationCapBps);
        const cappedVal = ev < maxEligible ? ev : maxEligible;
        borrowPowerUsdWad += bpsMulDown(cappedVal, h.collateralFactorBps);
        liquidationPowerUsdWad += bpsMulDown(ev, h.liquidationThresholdBps);
      }
    }
  }

  const healthFactorWad =
    debtValueUsdWad === 0n ? MAX_UINT256 : wadDivDown(liquidationPowerUsdWad, debtValueUsdWad);

  const currentLtvBps =
    totalCollateralUsdWad === 0n || debtValueUsdWad === 0n
      ? 0
      : Number(mulDivDown(debtValueUsdWad, BPS, totalCollateralUsdWad));

  let maxBorrowAssets = 0n;
  if (oracleValid && !anyHeldAssetPaused && !params.borrowPaused && borrowPowerUsdWad > debtValueUsdWad) {
    const headroomUsd = borrowPowerUsdWad - debtValueUsdWad;
    const headroomAssets = fromWadDown(headroomUsd, debtDecimals);
    const capRem =
      params.borrowCap > params.totalPoolBorrows ? params.borrowCap - params.totalPoolBorrows : 0n;

    maxBorrowAssets = headroomAssets;
    if (params.availablePoolLiquidity < maxBorrowAssets) maxBorrowAssets = params.availablePoolLiquidity;
    if (capRem < maxBorrowAssets) maxBorrowAssets = capRem;
  }

  return {
    collateralValueUsdWad: totalCollateralUsdWad,
    borrowPowerUsdWad,
    liquidationPowerUsdWad,
    debtAssets: params.debtAssets,
    debtValueUsdWad,
    healthFactorWad,
    currentLtvBps,
    maxBorrowAssets,
    oracleValid,
    anyHeldAssetPaused,
    canBorrow: maxBorrowAssets > 0n,
  };
}

/**
 * Computes the maximum safe raw collateral amount withdrawable for `targetTokenAddress`
 * while preserving post-withdrawal borrow power and HF > 1.0 across the entire market/portfolio.
 */
export function previewMaxSafeCollateralWithdraw(params: {
  marketType: MarketType;
  holdings: CollateralAssetRiskInput[];
  targetTokenAddress: string;
  debtAssets: bigint;
  withdrawPaused: boolean;
  debtDecimals?: number;
}): bigint {
  if (params.withdrawPaused) return 0n;

  const target = params.holdings.find(
    (h) => h.tokenAddress.toLowerCase() === params.targetTokenAddress.toLowerCase()
  );
  if (!target || target.rawAmount === 0n) return 0n;

  // Full settlement unlocks 100% of remaining collateral
  if (params.debtAssets === 0n) return target.rawAmount;

  const debtDecimals = params.debtDecimals ?? USDC_DECIMALS;
  const debtUsd = toWad(params.debtAssets, debtDecimals);

  const isSafe = (withdrawRaw: bigint): boolean => {
    const simulatedHoldings = params.holdings.map((h) =>
      h.tokenAddress.toLowerCase() === params.targetTokenAddress.toLowerCase()
        ? { ...h, rawAmount: h.rawAmount - withdrawRaw }
        : h
    );
    const res = previewPositionRisk({
      marketType: params.marketType,
      holdings: simulatedHoldings,
      debtAssets: params.debtAssets,
      availablePoolLiquidity: 0n,
      borrowCap: 0n,
      totalPoolBorrows: 0n,
      borrowPaused: false,
      debtDecimals,
    });
    return res.oracleValid && debtUsd <= res.borrowPowerUsdWad && res.healthFactorWad > WAD;
  };

  if (!isSafe(0n)) return 0n;
  if (isSafe(target.rawAmount)) return target.rawAmount;

  // Binary search over [0, target.rawAmount]
  let low = 0n;
  let high = target.rawAmount;
  for (let i = 0; i < 64 && low + 1n < high; i++) {
    const mid = (low + high) / 2n;
    if (isSafe(mid)) {
      low = mid;
    } else {
      high = mid;
    }
  }
  return low;
}

/**
 * Preview liquidation bounds matching LiquidationEngine.sol (Invariants #14 & #15).
 */
export function previewLiquidationBounds(params: {
  debtAssets: bigint;
  healthFactorWad: bigint;
  oracleValid: boolean;
  closeFactorBps: number;
  liquidationBonusBps: number;
  borrowerCollateralRaw: bigint;
  collateralPrice: bigint;
  collateralPriceDecimals: number;
  collateralTokenDecimals: number;
  isB20: boolean;
  priceIncludesMultiplier: boolean;
  multiplierWad: bigint;
}): {
  eligible: boolean;
  maxRepayAssets: bigint;
  maxSeizeRawAmount: bigint;
} {
  if (
    !params.oracleValid ||
    params.debtAssets === 0n ||
    params.healthFactorWad > WAD ||
    params.borrowerCollateralRaw === 0n ||
    params.collateralPrice <= 0n
  ) {
    return { eligible: false, maxRepayAssets: 0n, maxSeizeRawAmount: 0n };
  }

  const maxRepayAssets =
    params.debtAssets <= DUST_DEBT_THRESHOLD
      ? params.debtAssets
      : bpsMulDown(params.debtAssets, params.closeFactorBps);

  const repayUsdWad = toWad(maxRepayAssets, USDC_DECIMALS);
  const maxSeizeUsdWad = bpsMulDown(repayUsdWad, Number(BPS) + params.liquidationBonusBps);

  const priceWad = toWad(params.collateralPrice, params.collateralPriceDecimals);
  const effectiveWad = wadDivDown(maxSeizeUsdWad, priceWad);
  const effectiveAmt = fromWadDown(effectiveWad, params.collateralTokenDecimals);
  let maxSeizeRaw =
    params.isB20 && !params.priceIncludesMultiplier
      ? wadDivDown(effectiveAmt, params.multiplierWad)
      : effectiveAmt;

  if (maxSeizeRaw > params.borrowerCollateralRaw) {
    maxSeizeRaw = params.borrowerCollateralRaw;
  }

  return {
    eligible: maxRepayAssets > 0n && maxSeizeRaw > 0n,
    maxRepayAssets,
    maxSeizeRawAmount: maxSeizeRaw,
  };
}
