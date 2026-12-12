"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import {
  Button,
  Card,
  OracleStatusBadge,
  Skeleton,
} from "@/components/ui/Primitives";
import { ALLOWLISTED_ASSETS, getAllowlistedAssetByAddress } from "@/config/assets";
import { useMarkets } from "@/hooks/useMergedData";
import { formatBpsPercent, formatRayPercent, formatUsdc } from "@/lib/formatting/format";
import { cn, getMascotForTokenAddress } from "@/lib/utils";

type FilterType = "ALL" | "ISOLATED" | "PORTFOLIO";

export default function MarketsPage() {
  const { data: markets, isLoading } = useMarkets();
  const [filter, setFilter] = useState<FilterType>("ALL");

  const filtered = useMemo(() => {
    if (!markets) return [];
    if (filter === "ALL") return markets;
    return markets.filter((m) => m.descriptor.marketType === filter);
  }, [markets, filter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">Lending Markets</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Compare isolated single-stock markets and the unified B20 portfolio pool on Base
            Sepolia.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Filter markets by type"
          className="inline-flex p-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] self-start"
        >
          {(["ALL", "ISOLATED", "PORTFOLIO"] as const).map((tab) => (
            <button
              key={tab}
              role="tab"
              aria-selected={filter === tab}
              onClick={() => setFilter(tab)}
              className={cn(
                "px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer",
                filter === tab
                  ? "bg-[#0052FF] text-white"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              )}
            >
              {tab === "ALL" ? "All Markets" : tab === "ISOLATED" ? "Isolated" : "Unified Portfolio"}
            </button>
          ))}
        </div>
      </div>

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
              : filtered.map((m) => {
                  const colAsset = m.descriptor.isolatedCollateralAddress
                    ? getAllowlistedAssetByAddress(m.descriptor.isolatedCollateralAddress)
                    : null;
                  const oracles = Object.values(m.oracles);
                  const oracleStatus = oracles.every((o) => o.status === "HEALTHY")
                    ? "HEALTHY"
                    : (oracles[0]?.status ?? "UNCONFIGURED");
                  const utilPct = Math.min(100, (Number(m.utilizationRay) / 1e27) * 100);

                  return (
                    <tr
                      key={m.descriptor.id}
                      className="hover:bg-[var(--bg-elevated)]/60 transition-colors"
                    >
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={getMascotForTokenAddress(m.descriptor.isolatedCollateralAddress)}
                            alt={m.descriptor.name}
                            width={38}
                            height={38}
                            className="w-9 h-9 object-contain shrink-0"
                          />
                          <div className="space-y-0.5">
                            <Link
                              href={`/app/markets/${m.descriptor.key}`}
                              className="font-semibold hover:text-[#3B82F6] transition-colors"
                            >
                              {m.descriptor.name}
                            </Link>
                            <div className="flex items-center gap-1.5">
                              <span className="inline-flex items-center gap-1 text-[11px] text-[var(--status-healthy)]">
                                <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                                Allowlisted B20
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
                        <div className="inline-flex items-center gap-1.5">
                          <Link href={`/app/supply?market=${m.descriptor.key}`}>
                            <Button size="sm" variant="secondary">
                              Supply
                            </Button>
                          </Link>
                          <Link href={`/app/borrow?market=${m.descriptor.key}`}>
                            <Button size="sm">Borrow</Button>
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
          </tbody>
        </table>
      </Card>

      {/* Mobile / Tablet Stacked Cards */}
      <div className="lg:hidden space-y-4">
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
                    src={getMascotForTokenAddress(m.descriptor.isolatedCollateralAddress)}
                    alt={m.descriptor.name}
                    width={40}
                    height={40}
                    className="w-10 h-10 object-contain"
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
      </div>

      {/* Verified Allowlist Summary */}
      <Card className="p-5 space-y-3">
        <h2 className="text-sm font-semibold">Allowlisted B20 Collateral Registry (Base Sepolia)</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {ALLOWLISTED_ASSETS.map((a) => (
            <div
              key={a.tokenAddress}
              className="p-3.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-between gap-3"
            >
              <div className="space-y-0.5 min-w-0">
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
    </div>
  );
}
