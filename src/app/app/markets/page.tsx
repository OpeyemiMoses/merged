"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight, BarChart3, Coins, ShieldCheck } from "lucide-react";
import { B20DirectoryPanel } from "@/components/markets/B20DirectoryPanel";
import { EcosystemPartnersPanel } from "@/components/markets/EcosystemPartnersPanel";
import { LiquidationPanel } from "@/components/markets/LiquidationPanel";
import { LiveStockPriceRibbon } from "@/components/markets/LiveStockPriceRibbon";
import { DashboardEntrance, OrbInteractive } from "@/components/motion/MotionPrimitives";
import { RiseText, WriteInText } from "@/components/motion/TextAnimations";
import {
  Button,
  Card,
  OracleStatusBadge,
  Skeleton,
  SkeletonReveal,
} from "@/components/ui/Primitives";
import { ALLOWLISTED_ASSETS, getAllowlistedAssetByAddress } from "@/config/assets";
import { useMarkets } from "@/hooks/useMergedData";
import { formatBpsPercent, formatRayPercent, formatUsdc } from "@/lib/formatting/format";
import { cn, getStockLogoForTokenAddress } from "@/lib/utils";

type FilterType =
  | "ALL"
  | "ISOLATED"
  | "PORTFOLIO"
  | "LIQUIDATIONS"
  | "B20_DIRECTORY"
  | "ECOSYSTEM";

export default function MarketsPage() {
  const { data: markets, isLoading } = useMarkets();
  const [filter, setFilter] = useState<FilterType>("ALL");

  const filtered = useMemo(() => {
    if (!markets) return [];
    if (filter === "ALL") return markets;
    return markets.filter((m) => m.descriptor.marketType === filter);
  }, [markets, filter]);

  return (
    <DashboardEntrance className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight inline-flex items-center gap-2.5">
            <BarChart3 className="w-7 h-7 text-[#0047FF]" aria-hidden="true" />
            <RiseText as="span" mode="mount" text="Lending Markets" stagger={0.05} />
          </h1>
          <WriteInText
            as="p"
            mode="mount"
            delay={0.1}
            granularity="word"
            stepDelay={0.02}
            text="Compare isolated single-stock markets and the unified B20 portfolio pool on Base Sepolia."
            className="text-sm text-[var(--text-secondary)]"
          />
        </div>

        <div
          role="tablist"
          aria-label="Filter markets by type"
          className="flex flex-wrap items-center gap-x-6 gap-y-2 self-start pb-1"
        >
          {(
            ["ALL", "ISOLATED", "PORTFOLIO", "LIQUIDATIONS", "B20_DIRECTORY", "ECOSYSTEM"] as const
          ).map((tab) => (
            <button
              key={tab}
              role="tab"
              aria-selected={filter === tab}
              onClick={() => setFilter(tab)}
              className={cn(
                "pb-1.5 text-xs font-semibold transition-colors cursor-pointer merged-underline-hover",
                filter === tab
                  ? "text-[#0047FF] merged-underline-active"
                  : "text-[var(--text-secondary)] hover:text-[#0047FF]"
              )}
            >
              {tab === "ALL"
                ? "All Markets"
                : tab === "ISOLATED"
                  ? "Isolated"
                  : tab === "PORTFOLIO"
                    ? "Unified Portfolio"
                    : tab === "LIQUIDATIONS"
                      ? "Liquidations"
                      : tab === "B20_DIRECTORY"
                        ? "Base B20 Directory"
                        : "Ecosystem Partners"}
            </button>
          ))}
        </div>
      </div>

      {filter === "LIQUIDATIONS" ? (
        <LiquidationPanel />
      ) : filter === "B20_DIRECTORY" ? (
        <B20DirectoryPanel />
      ) : filter === "ECOSYSTEM" ? (
        <EcosystemPartnersPanel />
      ) : (
        <>
          <LiveStockPriceRibbon />
      {/* Desktop Table */}
      <Card className="hidden lg:block overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
              <th className="py-3.5 px-4">Market &amp; Collateral</th>
              <th className="py-3.5 px-4">Type</th>
              <th className="py-3.5 px-4">Supply APR / Est. APY</th>
              <th className="py-3.5 px-4">Borrow APR</th>
              <th className="py-3.5 px-4">Utilization</th>
              <th className="py-3.5 px-4">Supplied / Avail.</th>
              <th className="py-3.5 px-4">Max LTV / Liq.</th>
              <th className="py-3.5 px-4">Oracle</th>
              <th className="py-3.5 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)] text-sm">
            {isLoading
              ? [0, 1, 2].map((i) => (
                  <tr key={i}>
                    <td colSpan={9} className="p-4">
                      <Skeleton className="h-10 w-full" />
                    </td>
                  </tr>
                ))
              : filtered.map((m, idx) => {
                  const colAsset = m.descriptor.isolatedCollateralAddress
                    ? getAllowlistedAssetByAddress(m.descriptor.isolatedCollateralAddress)
                    : null;
                  const oracles = Object.values(m.oracles);
                  const oracleStatus = oracles.every((o) => o.status === "HEALTHY")
                    ? "HEALTHY"
                    : (oracles[0]?.status ?? "UNCONFIGURED");
                  const utilPct = Math.min(100, (Number(m.utilizationRay) / 1e27) * 100);

                  return (
                    <motion.tr
                      key={m.descriptor.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.32, delay: idx * 0.06 }}
                      className="hover:bg-[var(--bg-elevated)]/40 transition-colors"
                    >
                      <td className="py-5 px-5">
                        <div className="flex items-center gap-3.5">
                          <OrbInteractive
                            src={getStockLogoForTokenAddress(m.descriptor.isolatedCollateralAddress)}
                            alt={m.descriptor.name}
                            size={38}
                            tilt={idx % 2 === 0 ? -4 : 4}
                            className="w-9.5 h-9.5 rounded-full shrink-0"
                          />
                          <div className="space-y-0.5">
                            <Link
                              href={`/app/markets/${m.descriptor.key}`}
                              className="font-semibold hover:text-[#0047FF] transition-colors"
                            >
                              {m.descriptor.name}
                            </Link>
                            <div className="flex items-center gap-1.5">
                              <span className="inline-flex items-center gap-1 text-[11px] text-[var(--status-healthy)]">
                                <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                                Verified Collateral
                              </span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <span className="text-xs font-medium px-2 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-secondary)]">
                          {m.descriptor.marketType}
                        </span>
                      </td>
                      <td className="py-4 px-4 font-mono tabular-nums text-xs">
                        <div className="font-semibold text-[var(--status-healthy)]">
                          {formatRayPercent(m.supplyAprRay)} APR
                        </div>
                        <div className="text-[var(--text-muted)]">
                          ~{formatRayPercent(m.estimatedSupplyApyRay)} APY
                        </div>
                      </td>
                      <td className="py-4 px-4 font-mono tabular-nums font-semibold text-xs">
                        {formatRayPercent(m.borrowAprRay)} APR
                      </td>
                      <td className="py-4 px-4">
                        <div className="w-24 space-y-1">
                          <div className="text-xs font-mono tabular-nums">
                            {formatRayPercent(m.utilizationRay)}
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                            <div
                              className="h-full bg-[#0052FF] rounded-full"
                              style={{ width: `${utilPct}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4 font-mono tabular-nums text-xs">
                        <div className="font-medium">{formatUsdc(m.totalSupplierAssets)}</div>
                        <div className="text-[var(--text-muted)]">
                          Avail: {formatUsdc(m.availableLiquidity)}
                        </div>
                      </td>
                      <td className="py-4 px-4 font-mono tabular-nums text-xs">
                        {colAsset ? (
                          <>
                            <div>{formatBpsPercent(colAsset.collateralFactorBps, 0)}</div>
                            <div className="text-[var(--text-muted)]">
                              Liq {formatBpsPercent(colAsset.liquidationThresholdBps, 0)}
                            </div>
                          </>
                        ) : (
                          <>
                            <div>50–55%</div>
                            <div className="text-[var(--text-muted)]">60% Conc. Cap</div>
                          </>
                        )}
                      </td>
                      <td className="py-4 px-4">
                        <OracleStatusBadge status={oracleStatus} />
                      </td>
                      <td className="py-4 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link href={`/app/supply?market=${m.descriptor.key}`}>
                            <Button size="sm" variant="secondary">
                              <Coins className="w-3.5 h-3.5" aria-hidden="true" />
                              Supply
                            </Button>
                          </Link>
                          <Link href={`/app/borrow?market=${m.descriptor.key}`}>
                            <Button size="sm">
                              Borrow
                              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                            </Button>
                          </Link>
                        </div>
                      </td>
                    </motion.tr>
                  );
                })}
          </tbody>
        </table>
      </Card>

      {/* Mobile / Tablet Stacked Cards */}
      <div className="lg:hidden">
        <SkeletonReveal
          isLoading={isLoading}
          className="space-y-4"
          skeleton={
            <>
              {[0, 1, 2].map((i) => (
                <Card key={i} className="p-4 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <Skeleton className="w-10 h-10 rounded-full" />
                      <div className="space-y-1.5">
                        <Skeleton className="h-4 w-36" />
                        <Skeleton className="h-3 w-24" />
                      </div>
                    </div>
                    <Skeleton className="h-6 w-24 rounded-full" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <Skeleton className="h-10 w-full rounded-lg" />
                    <Skeleton className="h-10 w-full rounded-lg" />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <Skeleton className="h-9 w-full rounded-xl" />
                    <Skeleton className="h-9 w-full rounded-xl" />
                    <Skeleton className="h-9 w-full rounded-xl" />
                  </div>
                </Card>
              ))}
            </>
          }
        >
          {filtered.map((m) => {
            const oracles = Object.values(m.oracles);
            const oracleStatus = oracles.every((o) => o.status === "HEALTHY")
              ? "HEALTHY"
              : (oracles[0]?.status ?? "UNCONFIGURED");
            return (
              <Card key={m.descriptor.id} className="p-4 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <img
                      src={getStockLogoForTokenAddress(m.descriptor.isolatedCollateralAddress)}
                      alt={m.descriptor.name}
                      width={38}
                      height={38}
                      className="w-9.5 h-9.5 rounded-full object-contain"
                    />
                    <div>
                      <Link href={`/app/markets/${m.descriptor.key}`} className="font-semibold text-sm">
                        {m.descriptor.name}
                      </Link>
                      <p className="text-[11px] text-[var(--status-healthy)] inline-flex items-center gap-1 mt-0.5">
                        <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                        Allowlisted B20
                      </p>
                    </div>
                  </div>
                  <OracleStatusBadge status={oracleStatus} />
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs font-mono tabular-nums">
                  <div>
                    <span className="text-[var(--text-muted)] block font-sans">Available USDC</span>
                    {formatUsdc(m.availableLiquidity)}
                  </div>
                  <div>
                    <span className="text-[var(--text-muted)] block font-sans">Borrow / Supply APR</span>
                    {formatRayPercent(m.borrowAprRay)} / {formatRayPercent(m.supplyAprRay)}
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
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
        </SkeletonReveal>
      </div>

      {/* Verified Collateral Summary */}
      <Card className="p-6 space-y-4">
        <h2 className="text-sm font-semibold inline-flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#0047FF]" aria-hidden="true" />
          Verified Collateral Assets
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          {ALLOWLISTED_ASSETS.map((a) => (
            <div
              key={a.tokenAddress}
              className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-between gap-3"
            >
              <div className="space-y-1 min-w-0">
                <div className="font-semibold flex items-center gap-2">
                  <span>{a.displayName}</span>
                  <span className="font-mono text-[var(--text-muted)]">{a.symbol}</span>
                </div>
                <p className="font-mono text-[11px] text-[var(--text-muted)] truncate">
                  {a.tokenAddress}
                </p>
              </div>
              <div className="text-right font-mono tabular-nums shrink-0">
                <div>LTV {formatBpsPercent(a.collateralFactorBps, 0)}</div>
                <div className="text-[var(--text-muted)]">
                  Liq {formatBpsPercent(a.liquidationThresholdBps, 0)}
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>
        </>
      )}
    </DashboardEntrance>
  );
}
