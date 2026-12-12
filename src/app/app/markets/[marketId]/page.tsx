"use client";

import React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { formatUnits } from "viem";
import { RateCurveChart } from "@/components/charts/RateCurveChart";
import { DashboardEntrance, OrbInteractive } from "@/components/motion/MotionPrimitives";
import { AnimatedMetricValue, RiseText } from "@/components/motion/TextAnimations";
import {
  Button,
  Card,
  EmptyState,
  OracleStatusBadge,
  Skeleton,
} from "@/components/ui/Primitives";
import { getAllowlistedAssetByAddress } from "@/config/assets";
import { getAddressExplorerUrl } from "@/config/chains";
import { useMarkets } from "@/hooks/useMergedData";
import { formatBpsPercent, formatRayPercent, formatUsdc } from "@/lib/formatting/format";
import { getStockLogoForTokenAddress, shortenAddress } from "@/lib/utils";

export default function MarketDetailPage() {
  const params = useParams<{ marketId: string }>();
  const { data: markets, isLoading } = useMarkets();

  const market = markets?.find(
    (m) => m.descriptor.key === params.marketId || m.descriptor.id === params.marketId
  );

  if (isLoading) {
    return (
      <div className="space-y-8" aria-busy="true">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="flex items-center gap-3.5">
            <Skeleton className="w-13 h-13 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-8 w-56" />
              <Skeleton className="h-3.5 w-64" />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Skeleton className="h-10 w-28 rounded-xl" />
            <Skeleton className="h-10 w-28 rounded-xl" />
          </div>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <Card key={i} className="p-4 space-y-2">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="h-7 w-32" />
              <Skeleton className="h-3 w-24" />
            </Card>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-7 p-6 space-y-4">
            <Skeleton className="h-5 w-44" />
            <Skeleton className="h-56 w-full rounded-xl" />
          </Card>
          <Card className="lg:col-span-5 p-6 space-y-4">
            <Skeleton className="h-5 w-36" />
            {[0, 1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-7 w-full" />
            ))}
          </Card>
        </div>
      </div>
    );
  }

  if (!market) {
    return (
      <EmptyState
        title="Market not found"
        description="The requested market ID does not match any active Base Sepolia market."
        action={
          <Link href="/app/markets">
            <Button size="sm">Back to Markets</Button>
          </Link>
        }
      />
    );
  }

  return (
    <DashboardEntrance className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-5">
        <div className="space-y-2.5">
          <Link
            href="/app/markets"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[#0047FF] pb-0.5 merged-underline-hover"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Markets
          </Link>
          <div className="flex items-center gap-3.5">
            <OrbInteractive
              src={getStockLogoForTokenAddress(market.descriptor.isolatedCollateralAddress)}
              alt={market.descriptor.name}
              size={48}
              tilt={-4}
              className="w-12 h-12 rounded-full"
            />
            <div>
              <RiseText
                as="h1"
                mode="mount"
                text={market.descriptor.name}
                stagger={0.045}
                className="text-2xl sm:text-3xl font-bold tracking-tight"
              />
              <p className="text-xs text-[var(--text-secondary)] font-mono mt-1">
                Pool {shortenAddress(market.descriptor.poolAddress, 6)} · Vault{" "}
                {shortenAddress(market.descriptor.supplyVaultAddress, 6)}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Link href={`/app/supply?market=${market.descriptor.key}`}>
            <Button variant="secondary">Supply USDC</Button>
          </Link>
          <Link href={`/app/borrow?market=${market.descriptor.key}`}>
            <Button>Borrow USDC</Button>
          </Link>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
        <Card className="p-4 space-y-1">
          <p className="text-xs text-[var(--text-muted)]">Available Liquidity</p>
          <p className="text-xl font-semibold font-mono text-[#3B82F6]">
            <AnimatedMetricValue
              value={Number(formatUnits(market.availableLiquidity, 6))}
              prefix="$"
              decimals={2}
              mode="mount"
            />
          </p>
          <p className="text-[11px] text-[var(--text-muted)]">
            Supplied: {formatUsdc(market.totalSupplierAssets)}
          </p>
        </Card>

        <Card className="p-4 space-y-1">
          <p className="text-xs text-[var(--text-muted)]">Total Borrowed</p>
          <p className="text-xl font-semibold font-mono">
            <AnimatedMetricValue
              value={Number(formatUnits(market.totalBorrows, 6))}
              prefix="$"
              decimals={2}
              delay={0.06}
              mode="mount"
            />
          </p>
          <p className="text-[11px] text-[var(--text-muted)]">
            Cap: {formatUsdc(market.borrowCap)}
          </p>
        </Card>

        <Card className="p-4 space-y-1">
          <p className="text-xs text-[var(--text-muted)]">Borrow APR (Variable)</p>
          <p className="text-xl font-semibold font-mono">{formatRayPercent(market.borrowAprRay)}</p>
          <p className="text-[11px] text-[var(--text-muted)]">
            Utilization: {formatRayPercent(market.utilizationRay)}
          </p>
        </Card>

        <Card className="p-4 space-y-1">
          <p className="text-xs text-[var(--text-muted)]">Supply APR / Est. APY</p>
          <p className="text-xl font-semibold font-mono text-[var(--status-healthy)]">
            {formatRayPercent(market.supplyAprRay)}
          </p>
          <p className="text-[11px] text-[var(--text-muted)]">
            Est. APY: {formatRayPercent(market.estimatedSupplyApyRay)} · RF{" "}
            {formatBpsPercent(market.reserveFactorBps, 0)}
          </p>
        </Card>
      </div>

      {/* Rate Curve & Parameters */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold">Kinked Interest Rate Curve</h2>
              <p className="text-xs text-[var(--text-muted)]">
                Base 2% · Slope 1: 8% (10% at 80% kink) · Slope 2: 36% (46% at 100%)
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#0052FF]" /> Borrow APR
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#10b981]" /> Supply APR
              </span>
            </div>
          </div>
          <RateCurveChart
            currentUtilizationRay={market.utilizationRay}
            reserveFactorBps={market.reserveFactorBps}
          />
        </Card>

        <Card className="lg:col-span-5 p-5 space-y-4">
          <h2 className="text-sm font-semibold">Pool Controls &amp; Accounting</h2>
          <dl className="space-y-2.5 text-xs tabular-nums">
            <div className="flex justify-between py-1.5 border-b border-[var(--border-subtle)]">
              <dt className="text-[var(--text-secondary)]">Supply Cap</dt>
              <dd className="font-mono font-medium">{formatUsdc(market.supplyCap)}</dd>
            </div>
            <div className="flex justify-between py-1.5 border-b border-[var(--border-subtle)]">
              <dt className="text-[var(--text-secondary)]">Borrow Cap</dt>
              <dd className="font-mono font-medium">{formatUsdc(market.borrowCap)}</dd>
            </div>
            <div className="flex justify-between py-1.5 border-b border-[var(--border-subtle)]">
              <dt className="text-[var(--text-secondary)]">Reserve Factor</dt>
              <dd className="font-mono font-medium">{formatBpsPercent(market.reserveFactorBps, 0)}</dd>
            </div>
            <div className="flex justify-between py-1.5 border-b border-[var(--border-subtle)]">
              <dt className="text-[var(--text-secondary)]">Liquidation Close Factor</dt>
              <dd className="font-mono font-medium">{formatBpsPercent(market.closeFactorBps, 0)}</dd>
            </div>
            <div className="flex justify-between py-1.5 border-b border-[var(--border-subtle)]">
              <dt className="text-[var(--text-secondary)]">Borrow / Withdraw State</dt>
              <dd className="font-mono font-medium">
                {market.borrowPaused ? "Borrow Paused" : "Borrow Active"} ·{" "}
                {market.withdrawPaused ? "Withdraw Paused" : "Withdraw Active"}
              </dd>
            </div>
            <div className="flex justify-between py-1.5">
              <dt className="text-[var(--text-secondary)]">Pool Explorer</dt>
              <dd>
                <a
                  href={getAddressExplorerUrl(market.descriptor.poolAddress)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[#3B82F6] hover:underline font-mono"
                >
                  BaseScan <ExternalLink className="w-3 h-3" />
                </a>
              </dd>
            </div>
          </dl>
        </Card>
      </div>

      {/* Supported Collateral & Live Oracle Status */}
      <Card className="p-5 space-y-4">
        <h2 className="text-sm font-semibold">Supported Collateral &amp; Live Oracle Feeds</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {market.descriptor.supportedCollateralAddresses.map((addr) => {
            const cfg = getAllowlistedAssetByAddress(addr);
            const oracle = market.oracles[addr];
            const updatedStr =
              oracle && oracle.updatedAt > 0n
                ? new Date(Number(oracle.updatedAt) * 1000).toLocaleString()
                : "Unavailable";

            return (
              <div
                key={addr}
                className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold">{cfg?.displayName ?? shortenAddress(addr)}</p>
                    <p className="text-[11px] font-mono text-[var(--text-muted)]">{addr}</p>
                  </div>
                  {oracle ? <OracleStatusBadge status={oracle.status} /> : null}
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs font-mono tabular-nums">
                  <div>
                    <span className="font-sans text-[var(--text-muted)] block">Oracle Price</span>
                    {oracle
                      ? `$${Number(formatUnits(oracle.price, oracle.decimals)).toFixed(2)}`
                      : "--"}
                  </div>
                  <div>
                    <span className="font-sans text-[var(--text-muted)] block">Max LTV / Liq</span>
                    {cfg
                      ? `${formatBpsPercent(cfg.collateralFactorBps, 0)} / ${formatBpsPercent(cfg.liquidationThresholdBps, 0)}`
                      : "--"}
                  </div>
                  <div>
                    <span className="font-sans text-[var(--text-muted)] block">Liq Bonus</span>
                    {cfg ? formatBpsPercent(cfg.liquidationBonusBps, 0) : "--"}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)] pt-2 border-t border-[var(--border-subtle)]">
                  <span>Last updated: {updatedStr}</span>
                  <div className="flex items-center gap-3">
                    <span>
                      {oracle?.priceIncludesMultiplier
                        ? "Live synced · B20 multiplier aware"
                        : "Scaled by B20 multiplier onchain"}
                    </span>
                    <a
                      href="https://aerodrome.finance/swap"
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#0047FF] hover:underline"
                    >
                      Aerodrome <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </DashboardEntrance>
  );
}
