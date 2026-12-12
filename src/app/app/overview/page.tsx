"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Coins,
  Droplets,
  Landmark,
  Layers,
  RefreshCw,
  Shield,
  ShieldCheck,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { useAccount } from "wagmi";
import { LiveStockPriceRibbon } from "@/components/markets/LiveStockPriceRibbon";
import {
  DashboardCardMotion,
  DashboardEntrance,
  OrbInteractive,
} from "@/components/motion/MotionPrimitives";
import {
  AnimatedMetricValue,
  RiseText,
  WriteInText,
} from "@/components/motion/TextAnimations";
import { formatUnits } from "viem";
import {
  Button,
  Card,
  EmptyState,
  HealthBadge,
  InfoTooltip,
  OracleStatusBadge,
  Skeleton,
  SkeletonReveal,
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
import { getStockLogoForTokenAddress } from "@/lib/utils";

export default function OverviewPage() {
  const { isConnected } = useAccount();
  const { data: markets, isLoading, error, refetch } = useMarkets();
  const { data: userPositions, isLoading: posLoading } = useUserPositions();
  const { data: supplierPositions, isLoading: supLoading } = useSupplierPositions();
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
    <DashboardEntrance className="space-y-10">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5">
        <div className="space-y-2">
          <RiseText
            as="h1"
            mode="mount"
            text="Protocol Overview"
            stagger={0.05}
            className="text-3xl font-bold tracking-tight"
          />
          <WriteInText
            as="p"
            mode="mount"
            delay={0.1}
            granularity="word"
            stepDelay={0.02}
            text="Live onchain liquidity, borrowing markets, and price feed status across isolated and unified portfolio pools."
            className="text-sm text-[var(--text-secondary)] max-w-2xl"
          />
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <Button size="sm" variant="secondary" onClick={() => refreshAll()}>
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            Refresh
          </Button>
          <Link href="/app/borrow">
            <Button size="sm">
              <Coins className="w-3.5 h-3.5" aria-hidden="true" />
              Borrow USDC
            </Button>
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

      {/* Base Cobalt Blue Live Summary Banner */}
      <div className="merged-blue-band rounded-3xl p-6 sm:p-7 shadow-[0_18px_40px_-16px_rgba(0,71,255,0.45)]">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-0 lg:divide-x lg:divide-white/20 tabular-nums">
          <div className="lg:pr-6 space-y-1.5">
            <div className="text-xs text-white/75 inline-flex items-center gap-1.5">
              <Droplets className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <WriteInText
                as="span"
                mode="mount"
                text="Total Supplied Liquidity"
                granularity="char"
                delay={0.04}
                stepDelay={0.016}
              />
              <InfoTooltip
                tone="onBlue"
                label="Total Supplied Liquidity"
                content="Total USDC deposited by suppliers across all 7 pools, including both idle cash and USDC currently lent to borrowers."
              />
            </div>
            <SkeletonReveal
              isLoading={isLoading || !stats}
              skeleton={<Skeleton variant="onBlue" className="h-8 w-36 mt-1" />}
            >
              <p className="text-2xl sm:text-3xl font-bold font-mono text-white">
                <AnimatedMetricValue
                  value={stats ? Number(formatUnits(stats.supplied, 6)) : null}
                  prefix="$"
                  decimals={2}
                  delay={0.06}
                  mode="mount"
                />
              </p>
            </SkeletonReveal>
            <WriteInText
              as="p"
              mode="mount"
              delay={0.18}
              granularity="word"
              stepDelay={0.025}
              text="Across 7 USDC lending pools"
              className="text-[11px] text-white/70"
            />
          </div>

          <div className="lg:px-6 space-y-1.5">
            <div className="text-xs text-white/75 inline-flex items-center gap-1.5">
              <Wallet className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <WriteInText
                as="span"
                mode="mount"
                text="Available USDC Liquidity"
                granularity="char"
                delay={0.1}
                stepDelay={0.016}
              />
              <InfoTooltip
                tone="onBlue"
                label="Available USDC Liquidity"
                content="Idle USDC sitting in the pools right now that borrowers can draw immediately or suppliers can withdraw without waiting."
              />
            </div>
            <SkeletonReveal
              isLoading={isLoading || !stats}
              skeleton={<Skeleton variant="onBlue" className="h-8 w-36 mt-1" />}
            >
              <p className="text-2xl sm:text-3xl font-bold font-mono text-white">
                <AnimatedMetricValue
                  value={stats ? Number(formatUnits(stats.available, 6)) : null}
                  prefix="$"
                  decimals={2}
                  delay={0.12}
                  mode="mount"
                />
              </p>
            </SkeletonReveal>
            <WriteInText
              as="p"
              mode="mount"
              delay={0.24}
              granularity="word"
              stepDelay={0.025}
              text="Immediately borrowable / withdrawable"
              className="text-[11px] text-white/70"
            />
          </div>

          <div className="lg:px-6 space-y-1.5">
            <div className="text-xs text-white/75 inline-flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <WriteInText
                as="span"
                mode="mount"
                text="Total Borrowed"
                granularity="char"
                delay={0.16}
                stepDelay={0.016}
              />
              <InfoTooltip
                tone="onBlue"
                label="Total Borrowed"
                content="Active USDC debt currently lent out against stock collateral. Utilization is Total Borrowed divided by Total Supplied Liquidity."
              />
            </div>
            <SkeletonReveal
              isLoading={isLoading || !stats}
              skeleton={<Skeleton variant="onBlue" className="h-8 w-28 mt-1" />}
            >
              <p className="text-2xl sm:text-3xl font-bold font-mono text-white">
                <AnimatedMetricValue
                  value={stats ? Number(formatUnits(stats.borrowed, 6)) : null}
                  prefix="$"
                  decimals={2}
                  delay={0.18}
                  mode="mount"
                />
              </p>
            </SkeletonReveal>
            <p className="text-[11px] text-white/70">
              Utilization: {stats ? `${stats.utilPct.toFixed(2)}%` : "--"}
            </p>
          </div>

          <div className="lg:pl-6 space-y-1.5">
            <div className="text-xs text-white/75 inline-flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <WriteInText
                as="span"
                mode="mount"
                text="Protocol Reserves Accrued"
                granularity="char"
                delay={0.22}
                stepDelay={0.016}
              />
              <InfoTooltip
                tone="onBlue"
                label="Protocol Reserves Accrued"
                content="Cumulative 10% share of paid borrower interest retained as a timelocked safety reserve (the remaining 90% goes to USDC suppliers)."
              />
            </div>
            <SkeletonReveal
              isLoading={isLoading || !stats}
              skeleton={<Skeleton variant="onBlue" className="h-8 w-28 mt-1" />}
            >
              <p className="text-2xl sm:text-3xl font-bold font-mono text-white">
                <AnimatedMetricValue
                  value={stats ? Number(formatUnits(stats.reserves, 6)) : null}
                  prefix="$"
                  decimals={4}
                  delay={0.24}
                  mode="mount"
                />
              </p>
            </SkeletonReveal>
            <WriteInText
              as="p"
              mode="mount"
              delay={0.32}
              granularity="word"
              stepDelay={0.025}
              text="10% reserve factor · Timelocked"
              className="text-[11px] text-white/70"
            />
          </div>
        </div>
      </div>

      {/* Live Onchain Stock Prices Ribbon */}
      <LiveStockPriceRibbon />

      {/* Featured Markets */}
      <section className="space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold tracking-tight inline-flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-[#0047FF]" aria-hidden="true" />
            <RiseText as="span" text="Featured Lending Markets" stagger={0.04} />
          </h2>
          <Link
            href="/app/markets"
            className="text-xs font-semibold text-[#0047FF] pb-0.5 merged-underline-hover inline-flex items-center gap-1"
          >
            All markets <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <SkeletonReveal
          isLoading={isLoading}
          className="grid grid-cols-1 md:grid-cols-3 gap-6"
          skeleton={
            <>
              {[0, 1, 2].map((i) => (
                <Card key={i} className="overflow-hidden">
                  <div className="merged-card-top-wash px-6 py-5 flex items-center justify-between gap-3">
                    <Skeleton className="w-16 h-16 rounded-full" />
                    <div className="flex flex-col items-end gap-2">
                      <Skeleton className="h-6 w-28 rounded-full" />
                      <Skeleton className="h-3 w-16" />
                    </div>
                  </div>
                  <div className="p-6 space-y-4">
                    <div className="space-y-1.5">
                      <Skeleton className="h-5 w-44" />
                      <Skeleton className="h-3.5 w-32" />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <Skeleton className="h-14 w-full rounded-xl" />
                      <Skeleton className="h-14 w-full rounded-xl" />
                      <Skeleton className="h-10 w-full rounded-lg" />
                      <Skeleton className="h-10 w-full rounded-lg" />
                    </div>
                    <div className="grid grid-cols-3 gap-2.5 pt-4 border-t border-[var(--border-subtle)]">
                      <Skeleton className="h-9 w-full rounded-xl" />
                      <Skeleton className="h-9 w-full rounded-xl" />
                      <Skeleton className="h-9 w-full rounded-xl" />
                    </div>
                  </div>
                </Card>
              ))}
            </>
          }
        >
          {(markets ?? []).map((m, idx) => {
            const oracleStatuses = Object.values(m.oracles);
            const firstOracle = oracleStatuses[0];
            const allHealthy = oracleStatuses.every((o) => o.status === "HEALTHY");
            return (
              <DashboardCardMotion key={m.descriptor.id} delay={idx * 0.07} className="h-full">
                <Card className="overflow-hidden flex flex-col justify-between h-full">
                  {/* Split-Top Ice-Wash Header */}
                  <div className="merged-card-top-wash px-6 py-5 flex items-center justify-between gap-3">
                    <OrbInteractive
                      src={getStockLogoForTokenAddress(m.descriptor.isolatedCollateralAddress)}
                      alt={m.descriptor.name}
                      size={52}
                      tilt={idx % 2 === 0 ? -4 : 4}
                      className="w-13 h-13 rounded-full"
                    />
                    <div className="flex flex-col items-end gap-1.5">
                      {firstOracle ? (
                        <OracleStatusBadge status={allHealthy ? "HEALTHY" : firstOracle.status} />
                      ) : null}
                      <span className="text-[11px] font-mono text-[var(--text-muted)]">
                        {m.descriptor.marketType}
                      </span>
                    </div>
                  </div>

                  <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                    <div className="space-y-4">
                      <div className="space-y-1">
                        <h3 className="text-base font-bold">{m.descriptor.name}</h3>
                        <p className="text-xs text-[var(--text-muted)]">
                          Verified B20 collateral · Base
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-3 text-xs pt-1 tabular-nums">
                        <div className="p-3 rounded-xl bg-[var(--bg-elevated)]">
                          <p className="text-[var(--text-muted)]">Available USDC</p>
                          <p className="font-mono font-bold text-sm mt-1 text-[#0047FF]">
                            {formatUsdc(m.availableLiquidity)}
                          </p>
                        </div>
                        <div className="p-3 rounded-xl bg-[var(--bg-elevated)]">
                          <p className="text-[var(--text-muted)]">Borrow APR</p>
                          <p className="font-mono font-bold text-sm mt-1">
                            {formatRayPercent(m.borrowAprRay)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[var(--text-muted)]">Supply APR (Est. APY)</p>
                          <p className="font-mono font-medium mt-1">
                            {formatRayPercent(m.supplyAprRay)} ({formatRayPercent(m.estimatedSupplyApyRay)})
                          </p>
                        </div>
                        <div>
                          <p className="text-[var(--text-muted)]">Utilization</p>
                          <p className="font-mono font-medium mt-1">
                            {formatRayPercent(m.utilizationRay)}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2.5 pt-4 border-t border-[var(--border-subtle)] items-center">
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
                  </div>
                </Card>
              </DashboardCardMotion>
            );
          })}
        </SkeletonReveal>
      </section>

      {/* Connected User Positions & Supplied Vaults */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold inline-flex items-center gap-2">
              <Landmark className="w-4 h-4 text-[#0047FF]" aria-hidden="true" />
              Your Active Borrowing Positions
            </h2>
            <Link
              href="/app/portfolio"
              className="text-xs font-semibold text-[#0047FF] pb-0.5 merged-underline-hover"
            >
              Open Portfolio
            </Link>
          </div>
          {!isConnected ? (
            <EmptyState
              title="Wallet not connected"
              description="Connect a Base Sepolia wallet to inspect your locked B20 stock collateral, open USDC debt, and live Health Factor."
            />
          ) : (
            <SkeletonReveal
              isLoading={posLoading}
              skeleton={
                <div className="space-y-3">
                  {[0, 1].map((i) => (
                    <Card key={i} className="p-4 flex items-center justify-between gap-3">
                      <div className="space-y-2">
                        <Skeleton className="h-4 w-40" />
                        <Skeleton className="h-3.5 w-52" />
                      </div>
                      <Skeleton className="h-8 w-24 rounded-xl" />
                    </Card>
                  ))}
                </div>
              }
            >
              {activeBorrowerPositions.length === 0 ? (
                <EmptyState
                  title="No active borrowing positions"
                  description="Deposit allowlisted mAAPL or mNVDA collateral to borrow USDC with no fixed maturity date."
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
            </SkeletonReveal>
          )}
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold inline-flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#0047FF]" aria-hidden="true" />
              Your Supplied Vault Shares
            </h2>
            <Link
              href="/app/supply"
              className="text-xs font-semibold text-[#0047FF] pb-0.5 merged-underline-hover"
            >
              Manage Supply
            </Link>
          </div>
          {!isConnected ? (
            <EmptyState
              title="Wallet not connected"
              description="Connect your wallet to view your supply vault shares, underlying USDC claim, and available withdrawal liquidity."
            />
          ) : (
            <SkeletonReveal
              isLoading={supLoading}
              skeleton={
                <div className="space-y-3">
                  {[0, 1].map((i) => (
                    <Card key={i} className="p-4 flex items-center justify-between gap-3">
                      <div className="space-y-2">
                        <Skeleton className="h-4 w-40" />
                        <Skeleton className="h-3.5 w-52" />
                      </div>
                      <Skeleton className="h-8 w-28 rounded-xl" />
                    </Card>
                  ))}
                </div>
              }
            >
              {activeSupplierPositions.length === 0 ? (
                <EmptyState
                  title="No supplied liquidity yet"
                  description="Supply USDC into an isolated or unified portfolio lending vault to earn variable yield from realized borrower interest."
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
            </SkeletonReveal>
          )}
        </div>
      </section>

      {/* Protocol Risk Status */}
      <Card className="p-5 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-2.5 text-[var(--text-secondary)]">
          <ShieldCheck className="w-4 h-4 text-[var(--status-healthy)] shrink-0" aria-hidden="true" />
          <span>
            All collateral assets are verified onchain before borrowing is enabled. Stale price
            feeds or network interruptions pause new borrows and risky withdrawals automatically.
          </span>
        </div>
        <Link
          href="/app/markets"
          className="text-[#0047FF] font-semibold pb-0.5 merged-underline-hover shrink-0"
        >
          Compare Markets →
        </Link>
      </Card>
    </DashboardEntrance>
  );
}
