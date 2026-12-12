import type { Address, Hex } from "viem";
import type { MergedPublicClient } from "../../config/chains";
import { getAllowlistedAssetByAddress, TEST_ASSET_DISCLAIMER } from "../../config/assets";
import { BASE_SEPOLIA_CONFIG } from "../../config/contracts";
import { BASE_SEPOLIA_MARKETS, getMarketById } from "../../config/markets";
import type {
  CollateralHoldingSnapshot,
  MarketDescriptor,
  MarketSnapshot,
  OraclePriceSnapshot,
  SupplierPositionSnapshot,
  UserPositionSnapshot,
} from "../../types/protocol";
import { readB20TokenSnapshot } from "../b20/b20Adapter";
import { readOnchainCollateralValueUsd, readOracleSnapshot } from "../oracle/oracleService";
import { BPS, estimateCompoundedApyRay, mulDivDown } from "../risk/riskEngine";
import {
  CollateralVaultAbi,
  LendingPoolAbi,
  MarketRegistryAbi,
  PositionManagerAbi,
  ProtocolReserveAbi,
  SupplyVaultAbi,
} from "./abis";

/**
 * Reads live onchain state for a single market (isolated or unified portfolio).
 */
export async function readMarketSnapshot(
  client: MergedPublicClient,
  descriptor: MarketDescriptor
): Promise<MarketSnapshot> {
  const registry = BASE_SEPOLIA_CONFIG.contracts.marketRegistry;

  const [
    marketCfg,
    reserveFactorBps,
    totalCash,
    totalBorrows,
    totalReserves,
    totalSupplierAssets,
    availableLiquidity,
    utilizationRay,
    borrowAprRay,
    supplyAprRay,
    borrowIndexRay,
    lastAccrualTimestamp,
  ] = await Promise.all([
    client.readContract({
      address: registry,
      abi: MarketRegistryAbi,
      functionName: "getMarketConfig",
      args: [descriptor.id],
    }),
    client.readContract({
      address: descriptor.poolAddress,
      abi: LendingPoolAbi,
      functionName: "reserveFactorBps",
    }),
    client.readContract({
      address: descriptor.poolAddress,
      abi: LendingPoolAbi,
      functionName: "totalCash",
    }),
    client.readContract({
      address: descriptor.poolAddress,
      abi: LendingPoolAbi,
      functionName: "previewTotalBorrows",
    }),
    client.readContract({
      address: descriptor.poolAddress,
      abi: LendingPoolAbi,
      functionName: "previewTotalReserves",
    }),
    client.readContract({
      address: descriptor.poolAddress,
      abi: LendingPoolAbi,
      functionName: "totalSupplierAssets",
    }),
    client.readContract({
      address: descriptor.poolAddress,
      abi: LendingPoolAbi,
      functionName: "availableLiquidity",
    }),
    client.readContract({
      address: descriptor.poolAddress,
      abi: LendingPoolAbi,
      functionName: "utilizationRay",
    }),
    client.readContract({
      address: descriptor.poolAddress,
      abi: LendingPoolAbi,
      functionName: "borrowRatePerYearRay",
    }),
    client.readContract({
      address: descriptor.poolAddress,
      abi: LendingPoolAbi,
      functionName: "supplyRatePerYearRay",
    }),
    client.readContract({
      address: descriptor.poolAddress,
      abi: LendingPoolAbi,
      functionName: "previewBorrowIndexRay",
    }),
    client.readContract({
      address: descriptor.poolAddress,
      abi: LendingPoolAbi,
      functionName: "lastAccrualTimestamp",
    }),
  ]);

  const oracleEntries = await Promise.all(
    descriptor.supportedCollateralAddresses.map(async (token) => {
      const snap = await readOracleSnapshot(client, token);
      return [token, snap] as const;
    })
  );

  const oracles = Object.fromEntries(oracleEntries) as Record<Address, OraclePriceSnapshot>;

  return {
    descriptor,
    active: marketCfg.active,
    borrowPaused: marketCfg.borrowPaused,
    withdrawPaused: marketCfg.withdrawPaused,
    supplyCap: marketCfg.supplyCap,
    borrowCap: marketCfg.borrowCap,
    closeFactorBps: Number(marketCfg.closeFactorBps),
    reserveFactorBps: Number(reserveFactorBps),
    totalCash,
    totalBorrows,
    totalReserves,
    totalSupplierAssets,
    availableLiquidity,
    utilizationRay,
    borrowAprRay,
    supplyAprRay,
    estimatedSupplyApyRay: estimateCompoundedApyRay(supplyAprRay),
    borrowIndexRay,
    lastAccrualTimestamp,
    oracles,
  };
}

export async function readAllMarketSnapshots(client: MergedPublicClient): Promise<MarketSnapshot[]> {
  return Promise.all(BASE_SEPOLIA_MARKETS.map((m) => readMarketSnapshot(client, m)));
}

/**
 * Reads a borrower's complete onchain position (debt, health, LTV, and B20 collateral holdings).
 */
export async function readUserPosition(
  client: MergedPublicClient,
  marketId: Hex,
  user: Address
): Promise<UserPositionSnapshot> {
  const descriptor = getMarketById(marketId);
  if (!descriptor) {
    throw new Error(`Unknown marketId: ${marketId}`);
  }

  const posMgr = BASE_SEPOLIA_CONFIG.contracts.positionManager;
  const colVault = BASE_SEPOLIA_CONFIG.contracts.collateralVault;
  const registry = BASE_SEPOLIA_CONFIG.contracts.marketRegistry;

  const [scaledDebt, summary] = await Promise.all([
    client.readContract({
      address: posMgr,
      abi: PositionManagerAbi,
      functionName: "scaledDebtOf",
      args: [marketId, user],
    }),
    client.readContract({
      address: posMgr,
      abi: PositionManagerAbi,
      functionName: "getPositionSummary",
      args: [marketId, user],
    }),
  ]);

  const holdings: CollateralHoldingSnapshot[] = await Promise.all(
    descriptor.supportedCollateralAddresses.map(async (tokenAddress) => {
      const [rawAmount, scaledAmount, b20Snap, oracleSnap, assetCfg, valRes] = await Promise.all([
        client.readContract({
          address: colVault,
          abi: CollateralVaultAbi,
          functionName: "rawCollateralOf",
          args: [marketId, user, tokenAddress],
        }),
        client.readContract({
          address: colVault,
          abi: CollateralVaultAbi,
          functionName: "scaledCollateralOf",
          args: [marketId, user, tokenAddress],
        }),
        readB20TokenSnapshot(client, tokenAddress),
        readOracleSnapshot(client, tokenAddress),
        client.readContract({
          address: registry,
          abi: MarketRegistryAbi,
          functionName: "getAssetConfig",
          args: [tokenAddress],
        }),
        client.readContract({
          address: colVault,
          abi: CollateralVaultAbi,
          functionName: "rawCollateralOf",
          args: [marketId, user, tokenAddress],
        }).then((raw) => readOnchainCollateralValueUsd(client, tokenAddress, raw)),
      ]);

      const allowlisted = getAllowlistedAssetByAddress(tokenAddress);
      return {
        tokenAddress,
        symbol: allowlisted?.symbol ?? b20Snap.symbol,
        displayName: allowlisted?.displayName ?? b20Snap.name,
        rawAmount,
        scaledAmount,
        multiplierWad: b20Snap.multiplierWad,
        usdValueWad: valRes.valueUsdWad,
        oracleValid: oracleSnap.valid,
        oracleStatus: oracleSnap.status,
        oracleUpdatedAt: oracleSnap.updatedAt,
        collateralFactorBps: Number(assetCfg.collateralFactorBps),
        liquidationThresholdBps: Number(assetCfg.liquidationThresholdBps),
        concentrationCapBps: Number(assetCfg.concentrationCapBps),
        isTestAsset: allowlisted?.isTestAsset ?? b20Snap.isTestAsset,
        disclaimer: allowlisted?.disclaimer ?? b20Snap.disclaimer ?? TEST_ASSET_DISCLAIMER,
      };
    })
  );

  const currentLtvBps =
    summary.collateralValueUsdWad === 0n || summary.debtValueUsdWad === 0n
      ? 0
      : Number(mulDivDown(summary.debtValueUsdWad, BPS, summary.collateralValueUsdWad));

  return {
    marketId,
    marketType: descriptor.marketType,
    user,
    scaledDebt,
    debtAssets: summary.debtAssets,
    debtValueUsdWad: summary.debtValueUsdWad,
    collateralValueUsdWad: summary.collateralValueUsdWad,
    borrowPowerUsdWad: summary.borrowPowerUsdWad,
    liquidationPowerUsdWad: summary.liquidationPowerUsdWad,
    healthFactorWad: summary.healthFactorWad,
    currentLtvBps,
    maxBorrowAssets: summary.maxBorrowAssets,
    oracleValid: summary.oracleValid,
    holdings,
  };
}

/**
 * Reads a supplier's ERC-4626 vault shares, underlying USDC claim, and free-liquidity withdrawal cap.
 */
export async function readSupplierPosition(
  client: MergedPublicClient,
  marketId: Hex,
  user: Address
): Promise<SupplierPositionSnapshot> {
  const descriptor = getMarketById(marketId);
  if (!descriptor) {
    throw new Error(`Unknown marketId: ${marketId}`);
  }

  const [shareBalance, maxWithdrawableAssets, poolAvailableLiquidity] = await Promise.all([
    client.readContract({
      address: descriptor.supplyVaultAddress,
      abi: SupplyVaultAbi,
      functionName: "balanceOf",
      args: [user],
    }),
    client.readContract({
      address: descriptor.supplyVaultAddress,
      abi: SupplyVaultAbi,
      functionName: "maxWithdraw",
      args: [user],
    }),
    client.readContract({
      address: descriptor.poolAddress,
      abi: LendingPoolAbi,
      functionName: "availableLiquidity",
    }),
  ]);

  const underlyingClaimAssets =
    shareBalance === 0n
      ? 0n
      : await client.readContract({
          address: descriptor.supplyVaultAddress,
          abi: SupplyVaultAbi,
          functionName: "convertToAssets",
          args: [shareBalance],
        });

  return {
    marketId,
    vaultAddress: descriptor.supplyVaultAddress,
    user,
    shareBalance,
    underlyingClaimAssets,
    maxWithdrawableAssets,
    poolAvailableLiquidity,
    liquidityConstrained: underlyingClaimAssets > maxWithdrawableAssets,
  };
}

/**
 * Reads protocol transparency data (contract addresses, reserve custodian state, and all markets).
 */
export async function readProtocolTransparencySnapshot(client: MergedPublicClient) {
  const reserveAddr = BASE_SEPOLIA_CONFIG.contracts.protocolReserve;
  const [reserveFloor, timelockDelay, markets] = await Promise.all([
    client.readContract({
      address: reserveAddr,
      abi: ProtocolReserveAbi,
      functionName: "reserveFloor",
    }),
    client.readContract({
      address: reserveAddr,
      abi: ProtocolReserveAbi,
      functionName: "timelockDelay",
    }),
    readAllMarketSnapshots(client),
  ]);

  return {
    chainId: BASE_SEPOLIA_CONFIG.chainId,
    network: BASE_SEPOLIA_CONFIG.network,
    explorerUrl: BASE_SEPOLIA_CONFIG.explorerUrl,
    posture: BASE_SEPOLIA_CONFIG.posture,
    notice: BASE_SEPOLIA_CONFIG.notice,
    contracts: BASE_SEPOLIA_CONFIG.contracts,
    reserveFloor,
    timelockDelay,
    markets,
  };
}
