import { describe, expect, it } from "vitest";
import {
  calculateBorrowRatePerYearRay,
  calculateCollateralValueUsdWad,
  calculateSupplyAprRay,
  calculateUtilizationRay,
  estimateCompoundedApyRay,
  MAX_UINT256,
  previewLiquidationBounds,
  previewMaxSafeCollateralWithdraw,
  previewPositionRisk,
  RAY,
  WAD,
} from "@/lib/risk/riskEngine";

describe("riskEngine — Solidity parity & lending math", () => {
  it("matches kinked interest rate curve (2% base, 10% at 80% kink, 46% at 100%)", () => {
    expect(calculateBorrowRatePerYearRay(0n)).toBe(20_000_000_000_000_000_000_000_000n); // 2%
    expect(calculateBorrowRatePerYearRay(400_000_000_000_000_000_000_000_000n)).toBe(
      60_000_000_000_000_000_000_000_000n // 6%
    );
    expect(calculateBorrowRatePerYearRay(800_000_000_000_000_000_000_000_000n)).toBe(
      100_000_000_000_000_000_000_000_000n // 10%
    );
    expect(calculateBorrowRatePerYearRay(RAY)).toBe(460_000_000_000_000_000_000_000_000n); // 46%

    // Supply APR at 80% U with 10% reserve factor = 10% * 80% * 90% = 7.2%
    const supplyApr = calculateSupplyAprRay(800_000_000_000_000_000_000_000_000n, 1000);
    expect(supplyApr).toBe(72_000_000_000_000_000_000_000_000n);

    // Compounded APY must strictly exceed simple APR when APR > 0
    const supplyApy = estimateCompoundedApyRay(supplyApr);
    expect(supplyApy).toBeGreaterThan(supplyApr);
  });

  it("calculates utilization cleanly", () => {
    expect(calculateUtilizationRay(200_000_000n, 800_000_000n, 0n)).toBe(
      800_000_000_000_000_000_000_000_000n
    );
    expect(calculateUtilizationRay(1_000_000_000n, 0n, 0n)).toBe(0n);
  });

  it("prevents B20 multiplier double-counting when priceIncludesMultiplier=true", () => {
    // 10 tokens @ $200, 2.0x multiplier
    const totalReturnVal = calculateCollateralValueUsdWad({
      rawAmount: 10n * WAD,
      tokenDecimals: 18,
      price: 200n * 10n ** 8n,
      priceDecimals: 8,
      isB20: true,
      priceIncludesMultiplier: true,
      multiplierWad: 2n * WAD,
    });
    expect(totalReturnVal).toBe(2_000n * WAD);

    const underlyingVal = calculateCollateralValueUsdWad({
      rawAmount: 10n * WAD,
      tokenDecimals: 18,
      price: 200n * 10n ** 8n,
      priceDecimals: 8,
      isB20: true,
      priceIncludesMultiplier: false,
      multiplierWad: 2n * WAD,
    });
    expect(underlyingVal).toBe(4_000n * WAD);
  });

  it("enforces portfolio concentration cap and fail-closed single-asset oracle invalidation", () => {
    const aaplHolding = {
      tokenAddress: "0x0000000000000000000000000000000000000001",
      rawAmount: 100n * WAD, // $20,000
      tokenDecimals: 18,
      price: 200n * 10n ** 8n,
      priceDecimals: 8,
      oracleValid: true,
      assetPaused: false,
      isB20: true,
      priceIncludesMultiplier: true,
      multiplierWad: WAD,
      collateralFactorBps: 5500,
      liquidationThresholdBps: 7000,
      concentrationCapBps: 6000, // 60% cap
      volatilityHaircutBps: 0,
    };

    // Single asset in portfolio -> capped at 60% ($12,000 * 55% = $6,600)
    const single = previewPositionRisk({
      marketType: "PORTFOLIO",
      holdings: [aaplHolding],
      debtAssets: 0n,
      availablePoolLiquidity: 100_000_000_000n,
      borrowCap: 100_000_000_000n,
      totalPoolBorrows: 0n,
      borrowPaused: false,
    });
    expect(single.collateralValueUsdWad).toBe(20_000n * WAD);
    expect(single.borrowPowerUsdWad).toBe(6_600n * WAD);
    expect(single.healthFactorWad).toBe(MAX_UINT256);

    // Add second asset ($20,000 NVDA) -> 50/50 split < 60% cap -> full $11,000 + $10,000 = $21,000 borrow power
    const nvdaHolding = {
      ...aaplHolding,
      tokenAddress: "0x0000000000000000000000000000000000000002",
      rawAmount: 200n * WAD, // $20,000 @ $100
      price: 100n * 10n ** 8n,
      collateralFactorBps: 5000,
      liquidationThresholdBps: 6500,
    };

    const balanced = previewPositionRisk({
      marketType: "PORTFOLIO",
      holdings: [aaplHolding, nvdaHolding],
      debtAssets: 0n,
      availablePoolLiquidity: 100_000_000_000n,
      borrowCap: 100_000_000_000n,
      totalPoolBorrows: 0n,
      borrowPaused: false,
    });
    expect(balanced.collateralValueUsdWad).toBe(40_000n * WAD);
    expect(balanced.borrowPowerUsdWad).toBe(21_000n * WAD);

    // If ONE held asset oracle is invalid -> portfolio fails closed
    const invalidOracle = previewPositionRisk({
      marketType: "PORTFOLIO",
      holdings: [aaplHolding, { ...nvdaHolding, oracleValid: false }],
      debtAssets: 5_000_000_000n,
      availablePoolLiquidity: 100_000_000_000n,
      borrowCap: 100_000_000_000n,
      totalPoolBorrows: 5_000_000_000n,
      borrowPaused: false,
    });
    expect(invalidOracle.oracleValid).toBe(false);
    expect(invalidOracle.maxBorrowAssets).toBe(0n);
    expect(invalidOracle.canBorrow).toBe(false);
  });

  it("computes safe withdrawable collateral accurately", () => {
    const holding = {
      tokenAddress: "0x0000000000000000000000000000000000000001",
      rawAmount: 100n * WAD, // $20,000 -> $11,000 borrow power
      tokenDecimals: 18,
      price: 200n * 10n ** 8n,
      priceDecimals: 8,
      oracleValid: true,
      assetPaused: false,
      isB20: true,
      priceIncludesMultiplier: true,
      multiplierWad: WAD,
      collateralFactorBps: 5500,
      liquidationThresholdBps: 7000,
      concentrationCapBps: 10000,
      volatilityHaircutBps: 0,
    };

    // With $5,500 debt, user needs $10,000 collateral (50 tokens) -> 50 tokens safely withdrawable
    const safeWithdraw = previewMaxSafeCollateralWithdraw({
      marketType: "ISOLATED",
      holdings: [holding],
      targetTokenAddress: holding.tokenAddress,
      debtAssets: 5_500_000_000n,
      withdrawPaused: false,
    });
    expect(safeWithdraw).toBeGreaterThanOrEqual(49n * WAD);
    expect(safeWithdraw).toBeLessThanOrEqual(50n * WAD);

    // With 0 debt, 100% is withdrawable
    expect(
      previewMaxSafeCollateralWithdraw({
        marketType: "ISOLATED",
        holdings: [holding],
        targetTokenAddress: holding.tokenAddress,
        debtAssets: 0n,
        withdrawPaused: false,
      })
    ).toBe(100n * WAD);
  });

  it("enforces liquidation eligibility and seizure bounds", () => {
    // Healthy position (HF = 1.2) -> not liquidatable
    const healthy = previewLiquidationBounds({
      debtAssets: 10_000_000_000n,
      healthFactorWad: (12n * WAD) / 10n,
      oracleValid: true,
      closeFactorBps: 5000,
      liquidationBonusBps: 500,
      borrowerCollateralRaw: 100n * WAD,
      collateralPrice: 200n * 10n ** 8n,
      collateralPriceDecimals: 8,
      collateralTokenDecimals: 18,
      isB20: true,
      priceIncludesMultiplier: true,
      multiplierWad: WAD,
    });
    expect(healthy.eligible).toBe(false);

    // Unhealthy position (HF = 0.93) @ $140/share -> 50% close factor = 5,250 USDC, max seize = $5,512.50 / $140 = 39.375 shares
    const unhealthy = previewLiquidationBounds({
      debtAssets: 10_500_000_000n,
      healthFactorWad: (93n * WAD) / 100n,
      oracleValid: true,
      closeFactorBps: 5000,
      liquidationBonusBps: 500,
      borrowerCollateralRaw: 100n * WAD,
      collateralPrice: 140n * 10n ** 8n,
      collateralPriceDecimals: 8,
      collateralTokenDecimals: 18,
      isB20: true,
      priceIncludesMultiplier: true,
      multiplierWad: WAD,
    });
    expect(unhealthy.eligible).toBe(true);
    expect(unhealthy.maxRepayAssets).toBe(5_250_000_000n);
    expect(unhealthy.maxSeizeRawAmount).toBe(39_375_000_000_000_000_000n);
  });
});
