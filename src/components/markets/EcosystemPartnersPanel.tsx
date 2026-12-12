"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  ArrowUpRight,
  ExternalLink,
  Layers,
  Loader2,
  Radio,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import { Button, Card, Skeleton, SkeletonReveal } from "@/components/ui/Primitives";
import { getStockLogoForSymbol, shortenAddress } from "@/lib/utils";
import type { EcosystemPartnersPayload } from "@/app/api/ecosystem-partners/route";

function formatCompactUsd(val: number): string {
  if (!Number.isFinite(val)) return "$0";
  if (val >= 1_000_000_000) return `$${(val / 1_000_000_000).toFixed(2)}B`;
  if (val >= 1_000_000) return `$${(val / 1_000_000).toFixed(2)}M`;
  if (val >= 1_000) return `$${(val / 1_000).toFixed(1)}K`;
  return `$${val.toFixed(2)}`;
}

export function EcosystemPartnersPanel() {
  const [data, setData] = useState<EcosystemPartnersPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/ecosystem-partners", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to fetch ecosystem partner telemetry");
      const json = (await res.json()) as EcosystemPartnersPayload;
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load ecosystem data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSyncPricesNow = async () => {
    setSyncing(true);
    setSyncMessage(null);
    try {
      const res = await fetch("/api/oracle/sync", { method: "POST" });
      const json = (await res.json()) as { updatedCount?: number; error?: string };
      if (!res.ok) throw new Error(json.error || "Sync failed");
      const count = json.updatedCount ?? 0;
      setSyncMessage(
        count > 0
          ? `Synced ${count} Base Sepolia price feed${count === 1 ? "" : "s"} to live market prices onchain.`
          : "All 6 Base Sepolia feeds are already synced with live market prices."
      );
      await loadData();
    } catch (err) {
      setSyncMessage(err instanceof Error ? err.message : "Could not sync feeds");
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Top Partner Summary Strip */}
      <div className="merged-blue-band rounded-3xl p-6 sm:p-7 shadow-[0_18px_40px_-16px_rgba(0,71,255,0.45)]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1.5 max-w-2xl">
            <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              Base Ecosystem Integrations
            </h2>
            <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
              Merged combines a custom native lending engine for B20 tokenized stocks with live
              Chainlink Base Mainnet NAV feeds, Aerodrome B20/USDC liquidity routing, and Morpho
              Base benchmark composability.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button
              size="sm"
              variant="white"
              disabled={syncing}
              onClick={() => void handleSyncPricesNow()}
            >
              {syncing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Radio className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              {syncing ? "Syncing Prices…" : "Sync Live Prices Onchain"}
            </Button>
            <button
              type="button"
              onClick={() => void loadData()}
              disabled={loading}
              className="px-3.5 py-2 text-xs font-semibold text-white/90 hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
        </div>
        {syncMessage ? (
          <p className="mt-4 pt-3 border-t border-white/20 text-xs text-white/90 font-medium">
            {syncMessage}
          </p>
        ) : null}
      </div>

      {error ? (
        <Card className="p-5 border-[var(--status-danger)]/40 bg-[var(--status-danger-bg)] text-xs">
          {error}
        </Card>
      ) : null}

      {/* 1. Live Real-Time Price Relay (Base Sepolia <-> Chainlink Base NAV & Live Equities) */}
      <Card className="p-6 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <h3 className="text-base font-bold inline-flex items-center gap-2">
              <Radio className="w-4 h-4 text-[#0047FF]" aria-hidden="true" />
              Live Onchain Stock Price Relay (Chainlink &amp; Market Feeds)
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Our 24/7 autonomous worker relays real-world equity and Chainlink Base Mainnet NAV
              prices into Base Sepolia feeds so Health Factors and Auto-Repay Guards react to live
              market moves.
            </p>
          </div>
          {data?.priceRelay ? (
            <span className="text-[11px] font-medium text-[var(--status-healthy)] inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              Auto-Synced Every 3 Min
            </span>
          ) : null}
        </div>

        <SkeletonReveal
          isLoading={loading}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
          skeleton={
            <>
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div
                  key={i}
                  className="p-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 space-y-3"
                >
                  <div className="flex items-center gap-3">
                    <Skeleton className="w-10 h-10 rounded-full" />
                    <div className="space-y-1.5">
                      <Skeleton className="h-4 w-20" />
                      <Skeleton className="h-3 w-36" />
                    </div>
                  </div>
                  <Skeleton className="h-8 w-28" />
                </div>
              ))}
            </>
          }
        >
          {(data?.priceRelay?.feeds ?? []).map((f) => (
            <div
              key={f.symbol}
              className="p-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={getStockLogoForSymbol(f.symbol)}
                    alt={f.symbol}
                    width={36}
                    height={36}
                    className="w-9 h-9 rounded-full object-contain shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-bold">{f.symbol}</p>
                    <p className="text-[11px] text-[var(--text-muted)] truncate">{f.sourceLabel}</p>
                  </div>
                </div>
                <span className="text-[11px] font-semibold text-[var(--status-healthy)] shrink-0">
                  Live
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs font-mono tabular-nums">
                <div className="p-2.5 rounded-xl bg-[var(--bg-surface)]">
                  <span className="font-sans text-[10px] uppercase tracking-wider text-[var(--text-muted)] block">
                    Onchain Price
                  </span>
                  <span className="font-bold text-sm text-[#0047FF]">
                    ${f.onchainPriceUsd.toFixed(2)}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-[var(--bg-surface)]">
                  <span className="font-sans text-[10px] uppercase tracking-wider text-[var(--text-muted)] block">
                    Live Reference
                  </span>
                  <span className="font-bold text-sm">
                    {f.livePriceUsd !== null ? `$${f.livePriceUsd.toFixed(2)}` : "--"}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                <span>Updated {new Date(f.onchainUpdatedAt).toLocaleTimeString()}</span>
                <a
                  href={`https://sepolia.basescan.org/address/${f.sepoliaFeedAddress}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[#0047FF] hover:underline font-medium"
                >
                  Feed <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          ))}
        </SkeletonReveal>
      </Card>

      {/* 2. Aerodrome Finance Live Base B20/USDC Liquidity */}
      <Card className="p-6 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <h3 className="text-base font-bold inline-flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#0047FF]" aria-hidden="true" />
              Aerodrome Finance (Base Mainnet B20 Liquidity)
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Live Base Mainnet B20/USDC liquidity pools on Aerodrome for acquiring stock
              collateral, routing repayments, and deepening liquidation execution.
            </p>
          </div>
          <a
            href="https://aerodrome.finance/swap"
            target="_blank"
            rel="noreferrer"
            className="text-xs font-semibold text-[#0047FF] inline-flex items-center gap-1 hover:underline"
          >
            Open Aerodrome <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        <SkeletonReveal
          isLoading={loading}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
          skeleton={
            <>
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="p-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 space-y-3"
                >
                  <Skeleton className="h-5 w-32" />
                  <Skeleton className="h-10 w-full rounded-xl" />
                  <Skeleton className="h-9 w-full rounded-xl" />
                </div>
              ))}
            </>
          }
        >
          {(data?.aerodromePools ?? []).map((pool) => (
            <div
              key={`${pool.pair}-${pool.tokenAddress}`}
              className="p-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold">{pool.pair}</p>
                  <span className="text-[11px] font-semibold text-[#0047FF]">{pool.dex}</span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs font-mono tabular-nums">
                  <div className="p-2 rounded-xl bg-[var(--bg-surface)]">
                    <span className="font-sans text-[10px] text-[var(--text-muted)] block">
                      Spot
                    </span>
                    ${pool.priceUsd.toFixed(2)}
                  </div>
                  <div className="p-2 rounded-xl bg-[var(--bg-surface)]">
                    <span className="font-sans text-[10px] text-[var(--text-muted)] block">
                      TVL
                    </span>
                    {formatCompactUsd(pool.liquidityUsd)}
                  </div>
                  <div className="p-2 rounded-xl bg-[var(--bg-surface)]">
                    <span className="font-sans text-[10px] text-[var(--text-muted)] block">
                      24h Vol
                    </span>
                    {formatCompactUsd(pool.volume24hUsd)}
                  </div>
                </div>
              </div>
              <a
                href={pool.swapUrl}
                target="_blank"
                rel="noreferrer"
                className="w-full py-2 px-3 rounded-xl bg-[var(--brand-blue-tint)] hover:bg-[#0047FF] text-[#0047FF] hover:text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                Swap on Aerodrome
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          ))}
        </SkeletonReveal>
      </Card>

      {/* 3. Morpho Blue Base Benchmarks & ERC-4626 Vault Composability */}
      <Card className="p-6 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <h3 className="text-base font-bold inline-flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#0047FF]" aria-hidden="true" />
              Morpho Blue Base Benchmarks &amp; Vault Composability
            </h3>
            <p className="text-xs text-[var(--text-secondary)] max-w-3xl">
              Live Base Mainnet lending rates from Morpho Blue (including B20 stock pairs). Merged
              complements isolated Morpho pairs with Unified Multi-Stock Portfolio credit (60%
              concentration cap) and an onchain Autonomous Repay Agent, while keeping every USDC
              Supply Vault ERC-4626 composable with meta-vault curators.
            </p>
          </div>
          <a
            href="https://app.morpho.org/base/earn"
            target="_blank"
            rel="noreferrer"
            className="text-xs font-semibold text-[#0047FF] inline-flex items-center gap-1 hover:underline"
          >
            Morpho on Base <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        <SkeletonReveal
          isLoading={loading}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
          skeleton={
            <>
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="p-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 space-y-3"
                >
                  <Skeleton className="h-5 w-36" />
                  <Skeleton className="h-12 w-full rounded-xl" />
                  <Skeleton className="h-4 w-28" />
                </div>
              ))}
            </>
          }
        >
          {(data?.morphoMarkets ?? []).map((m) => (
            <div
              key={m.marketId}
              className="p-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 flex flex-col justify-between gap-3"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold">{m.pair}</p>
                  <span className="text-[11px] font-medium text-[var(--text-muted)]">
                    {m.category === "B20_STOCK" ? "B20 Stock Pair" : "Base Benchmark"}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs font-mono tabular-nums">
                  <div className="p-2 rounded-xl bg-[var(--bg-surface)]">
                    <span className="font-sans text-[10px] text-[var(--text-muted)] block">
                      LLTV
                    </span>
                    {m.lltvPct.toFixed(1)}%
                  </div>
                  <div className="p-2 rounded-xl bg-[var(--bg-surface)]">
                    <span className="font-sans text-[10px] text-[var(--text-muted)] block">
                      Borrow
                    </span>
                    {m.borrowApyPct.toFixed(2)}%
                  </div>
                  <div className="p-2 rounded-xl bg-[var(--bg-surface)]">
                    <span className="font-sans text-[10px] text-[var(--text-muted)] block">
                      Supply
                    </span>
                    <span className="text-[var(--status-healthy)]">
                      {m.supplyApyPct.toFixed(2)}%
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)] pt-1">
                <span>Supplied: {formatCompactUsd(m.supplyAssetsUsd)}</span>
                <a
                  href={m.appUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[#0047FF] font-semibold hover:underline"
                >
                  Inspect <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          ))}
        </SkeletonReveal>
      </Card>

      {/* 4. Chainlink Base Mainnet Live B20 NAV Feeds */}
      <Card className="p-6 space-y-5">
        <div className="space-y-1">
          <h3 className="text-base font-bold inline-flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#0047FF]" aria-hidden="true" />
            Chainlink Base Mainnet B20 NAV Feeds
          </h3>
          <p className="text-xs text-[var(--text-secondary)]">
            Direct onchain reads from official Chainlink B20 NAV price aggregators on Base Mainnet.
            Merged uses identical feed interfaces and L2 sequencer checks for seamless mainnet
            migration.
          </p>
        </div>

        <SkeletonReveal
          isLoading={loading}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
          skeleton={
            <>
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div
                  key={i}
                  className="p-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 space-y-2"
                >
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-6 w-24" />
                  <Skeleton className="h-3 w-40" />
                </div>
              ))}
            </>
          }
        >
          {(data?.chainlinkNavFeeds ?? []).map((feed) => (
            <div
              key={feed.feedAddress}
              className="p-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-bold">{feed.symbol}</p>
                  <p className="text-[11px] text-[var(--text-muted)]">{feed.name}</p>
                </div>
                <p className="font-mono font-bold text-base text-[#0047FF] tabular-nums">
                  {feed.priceUsd !== null ? `$${feed.priceUsd.toFixed(2)}` : "--"}
                </p>
              </div>
              <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)] pt-1 border-t border-[var(--border-subtle)]">
                <span className="font-mono">{shortenAddress(feed.feedAddress, 5)}</span>
                <a
                  href={feed.explorerUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[#0047FF] hover:underline font-medium"
                >
                  BaseScan <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          ))}
        </SkeletonReveal>
      </Card>
    </div>
  );
}
