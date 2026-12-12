"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { ArrowRight, RefreshCw, ShieldCheck } from "lucide-react";
import { useAccount } from "wagmi";
import {
  Button,
  Card,
  EmptyState,
  HealthBadge,
  OracleStatusBadge,
  Skeleton,
  TestAssetTag,
} from "@/components/ui/Primitives";
import {
  useMarkets,
  useRefreshProtocol,
  useSupplierPositions,
  useUserPositions,
} from "@/hooks/useMergedData";
import {
  formatRayPercent,
  formatUsdc,
  formatWadUsd,
} from "@/lib/formatting/format";
import { getMascotForTokenAddress } from "@/lib/utils";

export default function OverviewPage() {
  const { isConnected } = useAccount();
  const { data: markets, isLoading, error, refetch } = useMarkets();
  const { data: userPositions } = useUserPositions();
  const { data: supplierPositions } = useSupplierPositions();
  const refreshAll = useRefreshProtocol();

  const stats = useMemo(() => {
    if (!markets) return null;
    let supplied = 0n;
    let borrowed = 0n;
    let available = 0n;
    let reserves = 0n;
    for (const m of markets) {
      supplied += m.totalSupplierAssets;
      borrowed += m.totalBorrows;
      available += m.availableLiquidity;
      reserves += m.totalReserves;
    }
    const utilPct = supplied > 0n ? Number((borrowed * 10_000n) / supplied) / 100 : 0;
    return { supplied, borrowed, available, reserves, utilPct };
  }, [markets]);

  const activeBorrowerPositions = useMemo(
    () => (userPositions ?? []).filter((p) => p.collateralValueUsdWad > 0n || p.debtAssets > 0n),
    [userPositions]
  );

  const activeSupplierPositions = useMemo(
    () => (supplierPositions ?? []).filter((s) => s.shareBalance > 0n),
    [supplierPositions]
  );

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">Protocol Overview</h1>
            <TestAssetTag label="Base Sepolia Testnet" />
          </div>
          <p className="text-sm text-[var(--text-secondary)]">
            Live onchain liquidity, borrowing markets, and oracle status across isolated and unified
            portfolio pools.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button size="sm" variant="secondary" onClick={() => refreshAll()}>
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            Refresh
          </Button>
          <Link href="/app/borrow">
            <Button size="sm">Borrow USDC</Button>
          </Link>
        </div>
      </div>

      {error ? (
        <Card className="p-5 border-[var(--status-danger)]/40 bg-[var(--status-danger-bg)] flex items-center justify-between gap-4">
          <p className="text-sm">Could not load live Base Sepolia market data: {error.message}</p>
          <Button size="sm" variant="secondary" onClick={() => refetch()}>
            Retry
          </Button>
        </Card>
      ) : null}

      {/* Protocol Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5 space-y-1">
          <p className="text-xs text-[var(--text-secondary)]">Total Supplied Liquidity</p>
          {isLoading || !stats ? (
            <Skeleton className="h-8 w-28" />
          ) : (
            <p className="text-2xl font-semibold font-mono tabular-nums">
              {formatUsdc(stats.supplied)}
            </p>
          )}
          <p className="text-xs text-[var(--text-muted)]">Testnet demo liquidity (mUSDC)</p>
        </Card>

        <Card className="p-5 space-y-1">
          <p className="text-xs text-[var(--text-secondary)]">Total Borrowed</p>
          {isLoading || !stats ? (
            <Skeleton className="h-8 w-28" />
          ) : (
            <p className="text-2xl font-semibold font-mono tabular-nums">
              {formatUsdc(stats.borrowed)}
            </p>
          )}
          <p className="text-xs text-[var(--text-muted)]">
            Utilization: {stats ? `${stats.utilPct.toFixed(2)}%` : "—"}
          </p>
        </Card>

        <Card className="p-5 space-y-1">
          <p className="text-xs text-[var(--text-secondary)]">Available USDC Liquidity</p>
          {isLoading || !stats ? (
            <Skeleton className="h-8 w-28" />
          ) : (
            <p className="text-2xl font-semibold font-mono tabular-nums text-[#3B82F6]">
              {formatUsdc(stats.available)}
            </p>
          )}
          <p className="text-xs text-[var(--text-muted)]">Immediately borrowable / withdrawable</p>
        </Card>

        <Card className="p-5 space-y-1">
          <p className="text-xs text-[var(--text-secondary)]">Protocol Reserves Accrued</p>
          {isLoading || !stats ? (
            <Skeleton className="h-8 w-28" />
          ) : (
            <p className="text-2xl font-semibold font-mono tabular-nums">
              {formatUsdc(stats.reserves, 4)}
            </p>
          )}
          <p className="text-xs text-[var(--text-muted)]">10% reserve factor · Timelocked</p>
        </Card>
      </div>

      {/* Featured Markets */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Featured Lending Markets</h2>
          <Link
            href="/app/markets"
            className="text-xs font-medium text-[#3B82F6] hover:underline inline-flex items-center gap-1"
          >
            All markets <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {isLoading
            ? [0, 1, 2].map((i) => (
                <Card key={i} className="p-5 space-y-4">
                  <Skeleton className="h-10 w-44" />
                  <Skeleton className="h-14 w-full" />
                  <Skeleton className="h-9 w-full" />
                </Card>
              ))
            : (markets ?? []).map((m) => {
                const oracleStatuses = Object.values(m.oracles);
                const firstOracle = oracleStatuses[0];
                const allHealthy = oracleStatuses.every((o) => o.status === "HEALTHY");
                return (
                  <Card key={m.descriptor.id} className="p-5 flex flex-col justify-between gap-4">
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <img
                            src={getMascotForTokenAddress(m.descriptor.isolatedCollateralAddress)}
                            alt={m.descriptor.name}
                            width={44}
                            height={44}
                            className="w-11 h-11 object-contain"
                          />
                          <div>
                            <h3 className="text-sm font-semibold">{m.descriptor.name}</h3>
                            <span className="text-[11px] text-[var(--text-muted)]">
                              {m.descriptor.marketType === "ISOLATED"
                                ? "Isolated Market"
                                : "Multi-Asset Portfolio"}
                            </span>
                          </div>
                        </div>
                        {firstOracle ? (
                          <OracleStatusBadge status={allHealthy ? "HEALTHY" : firstOracle.status} />
                        ) : null}
                      </div>

                      <div className="grid grid-cols-2 gap-3 text-xs pt-1 tabular-nums">
                        <div className="p-2.5 rounded-lg bg-[var(--bg-elevated)]">
                          <p className="text-[var(--text-muted)]">Available USDC</p>
                          <p className="font-mono font-semibold text-sm mt-0.5">
                            {formatUsdc(m.availableLiquidity)}
                          </p>
                        </div>
                        <div className="p-2.5 rounded-lg bg-[var(--bg-elevated)]">
                          <p className="text-[var(--text-muted)]">Borrow APR</p>
                          <p className="font-mono font-semibold text-sm mt-0.5">
                            {formatRayPercent(m.borrowAprRay)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[var(--text-muted)]">Supply APR (Est. APY)</p>
                          <p className="font-mono font-medium mt-0.5">
                            {formatRayPercent(m.supplyAprRay)} ({formatRayPercent(m.estimatedSupplyApyRay)})
                          </p>
                        </div>
                        <div>
                          <p className="text-[var(--text-muted)]">Utilization</p>
                          <p className="font-mono font-medium mt-0.5">
                            {formatRayPercent(m.utilizationRay)}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[var(--border-subtle)]">
                      <Link href={`/app/markets/${m.descriptor.key}`}>
                        <Button size="sm" variant="ghost" className="w-full">
                          Details
                        </Button>
                      </Link>
                      <Link href={`/app/supply?market=${m.descriptor.key}`}>
                        <Button size="sm" variant="secondary" className="w-full">
                          Supply
                        </Button>
                      </Link>
                      <Link href={`/app/borrow?market=${m.descriptor.key}`}>
                        <Button size="sm" className="w-full">
                          Borrow
                        </Button>
                      </Link>
                    </div>
                  </Card>
                );
              })}
        </div>
      </section>

      {/* Connected User Positions & Supplied Vaults */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">Your Active Borrowing Positions</h2>
            <Link href="/app/portfolio" className="text-xs text-[#3B82F6] hover:underline">
              Open Portfolio
            </Link>
          </div>
          {!isConnected ? (
            <EmptyState
              title="Wallet not connected"
              description="Connect a Base Sepolia wallet to inspect your locked B20 stock collateral, open USDC debt, and live Health Factor."
            />
          ) : activeBorrowerPositions.length === 0 ? (
            <EmptyState
              title="No active borrowing positions"
              description="Deposit allowlisted mAAPL or mNVDA test collateral to borrow USDC with no fixed maturity date."
              action={
                <Link href="/app/borrow">
                  <Button size="sm">Start Borrow Flow</Button>
                </Link>
              }
            />
          ) : (
            <div className="space-y-3">
              {activeBorrowerPositions.map((pos) => {
                const m = markets?.find((x) => x.descriptor.id === pos.marketId);
                return (
                  <Card key={pos.marketId} className="p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1">
                      <p className="text-sm font-semibold">{m?.descriptor.name ?? pos.marketType}</p>
                      <p className="text-xs text-[var(--text-secondary)] font-mono tabular-nums">
                        Collateral: {formatWadUsd(pos.collateralValueUsdWad)} · Debt:{" "}
                        {formatUsdc(pos.debtAssets)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <HealthBadge healthFactorWad={pos.healthFactorWad} />
                      <Link href={`/app/positions/${m?.descriptor.key ?? pos.marketId}`}>
                        <Button size="sm" variant="secondary">
                          Manage
                        </Button>
                      </Link>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">Your Supplied Vault Shares</h2>
            <Link href="/app/supply" className="text-xs text-[#3B82F6] hover:underline">
              Manage Supply
            </Link>
          </div>
          {!isConnected ? (
            <EmptyState
              title="Wallet not connected"
              description="Connect your wallet to view your ERC-4626 supply vault shares, underlying USDC claim, and available withdrawal liquidity."
            />
          ) : activeSupplierPositions.length === 0 ? (
            <EmptyState
              title="No supplied liquidity yet"
              description="Supply USDC into an isolated or unified portfolio ERC-4626 vault to earn variable yield from realized borrower interest."
              action={
                <Link href="/app/supply">
                  <Button size="sm" variant="secondary">
                    Supply USDC
                  </Button>
                </Link>
              }
            />
          ) : (
            <div className="space-y-3">
              {activeSupplierPositions.map((sup) => {
                const m = markets?.find((x) => x.descriptor.id === sup.marketId);
                return (
                  <Card key={sup.marketId} className="p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1">
                      <p className="text-sm font-semibold">{m?.descriptor.name ?? "USDC Vault"}</p>
                      <p className="text-xs text-[var(--text-secondary)] font-mono tabular-nums">
                        Claim: {formatUsdc(sup.underlyingClaimAssets)} · Free Withdraw:{" "}
                        {formatUsdc(sup.maxWithdrawableAssets)}
                      </p>
                    </div>
                    <Link href={`/app/supply?market=${m?.descriptor.key ?? ""}`}>
                      <Button size="sm" variant="secondary">
                        Withdraw / Add
                      </Button>
                    </Link>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Protocol Risk Status */}
      <Card className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-[var(--text-secondary)]">
          <ShieldCheck className="w-4 h-4 text-[var(--status-healthy)] shrink-0" aria-hidden="true" />
          <span>
            All collateral assets are strictly verified by contract address in{" "}
            <code className="font-mono text-[var(--text-primary)]">MarketRegistry</code>. Stale
            oracles or sequencer downtime fail closed on new borrows and risky withdrawals.
          </span>
        </div>
        <Link href="/app/transparency" className="text-[#3B82F6] font-medium hover:underline">
          View Transparency Report →
        </Link>
      </Card>
    </div>
  );
}
