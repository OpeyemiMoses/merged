"use client";

import React, { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  ExternalLink,
  FileText,
  Radio,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type { B20DirectoryPayload } from "@/app/api/b20-directory/route";
import { AnimatedMetricValue } from "@/components/motion/TextAnimations";
import { Button, Card, Skeleton, SkeletonReveal } from "@/components/ui/Primitives";
import { cn, shortenAddress } from "@/lib/utils";

function formatShortDate(iso: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function B20DirectoryPanel() {
  const [search, setSearch] = useState("");
  const [navOnly, setNavOnly] = useState(false);
  const [visibleCount, setVisibleCount] = useState(18);

  const { data, isLoading, error, refetch } = useQuery<B20DirectoryPayload>({
    queryKey: ["coinbase-b20-directory"],
    queryFn: async () => {
      const res = await fetch("/api/b20-directory");
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error ?? `HTTP ${res.status}`);
      }
      return (await res.json()) as B20DirectoryPayload;
    },
    staleTime: 300_000,
  });

  const filteredTokens = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return data.tokens.filter((t) => {
      if (navOnly && !t.navFeedAddress) return false;
      if (!q) return true;
      return (
        t.symbol.toLowerCase().includes(q) ||
        t.name.toLowerCase().includes(q) ||
        t.contractAddress.toLowerCase().includes(q) ||
        (t.isin?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [data, search, navOnly]);

  const displayedTokens = filteredTokens.slice(0, visibleCount);

  return (
    <div className="space-y-6">
      {/* Live Ecosystem Reference Banner */}
      <div className="merged-blue-band rounded-2xl p-5 sm:p-6 shadow-[0_14px_34px_-14px_rgba(0,71,255,0.4)]">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 sm:divide-x sm:divide-white/20 tabular-nums">
          <div className="space-y-1">
            <p className="text-xs text-white/75 inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              Live Base B20 Stocks
            </p>
            <SkeletonReveal
              isLoading={isLoading}
              skeleton={<Skeleton variant="onBlue" className="h-7 w-20" />}
            >
              <p className="text-2xl font-bold font-mono text-white">
                <AnimatedMetricValue value={data?.totalTokens ?? 0} mode="mount" />
              </p>
            </SkeletonReveal>
            <p className="text-[11px] text-white/70">Public Coinbase Tokenized Stocks feed</p>
          </div>

          <div className="sm:pl-5 space-y-1">
            <p className="text-xs text-white/75 inline-flex items-center gap-1.5">
              <Radio className="w-3.5 h-3.5" aria-hidden="true" />
              Chainlink NAV Feeds
            </p>
            <SkeletonReveal
              isLoading={isLoading}
              skeleton={<Skeleton variant="onBlue" className="h-7 w-16" />}
            >
              <p className="text-2xl font-bold font-mono text-white">
                <AnimatedMetricValue value={data?.navFeedCount ?? 0} delay={0.08} mode="mount" />
              </p>
            </SkeletonReveal>
            <p className="text-[11px] text-white/70">Live token-to-oracle NAV mappings</p>
          </div>

          <div className="sm:pl-5 space-y-1">
            <p className="text-xs text-white/75 inline-flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5" aria-hidden="true" />
              Corporate Actions Tracked
            </p>
            <SkeletonReveal
              isLoading={isLoading}
              skeleton={<Skeleton variant="onBlue" className="h-7 w-16" />}
            >
              <p className="text-2xl font-bold font-mono text-white">
                <AnimatedMetricValue
                  value={data?.corporateActionCount ?? 0}
                  delay={0.14}
                  mode="mount"
                />
              </p>
            </SkeletonReveal>
            <p className="text-[11px] text-white/70">Dividends &amp; multiplier adjustments</p>
          </div>
        </div>
      </div>

      {error ? (
        <Card className="p-5 border-[var(--status-danger)]/40 bg-[var(--status-danger-bg)] flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs sm:text-sm">
            Could not reach the public Base Tokenized Stocks feed: {error.message}
          </p>
          <Button size="sm" variant="secondary" onClick={() => refetch()}>
            Retry
          </Button>
        </Card>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Live Base B20 Token Directory */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setVisibleCount(18);
                }}
                placeholder="Search ticker, company, ISIN, or address (e.g. TSLAc, GOOGLc)..."
                className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] pl-10 pr-4 py-2.5 text-xs sm:text-sm"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                setNavOnly((v) => !v);
                setVisibleCount(18);
              }}
              className={cn(
                "px-3.5 py-2.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer shrink-0",
                navOnly
                  ? "border-[#0047FF] bg-[#0047FF] text-white"
                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[#0047FF]"
              )}
            >
              Chainlink NAV Feed Only ({data?.navFeedCount ?? 0})
            </button>
          </div>

          <SkeletonReveal
            isLoading={isLoading}
            className="grid grid-cols-1 sm:grid-cols-2 gap-4"
            skeleton={
              <>
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <Card key={i} className="p-4 space-y-3">
                    <div className="flex items-center gap-3">
                      <Skeleton className="w-9 h-9 rounded-full" />
                      <div className="space-y-1.5 flex-1">
                        <Skeleton className="h-4 w-28" />
                        <Skeleton className="h-3 w-40" />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <Skeleton className="h-9 w-full rounded-lg" />
                      <Skeleton className="h-9 w-full rounded-lg" />
                    </div>
                  </Card>
                ))}
              </>
            }
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {displayedTokens.map((token) => (
                <Card
                  key={token.contractAddress}
                  className="p-4 space-y-3 hover:border-[#0047FF]/35 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-3 min-w-0">
                      {token.iconUrl ? (
                        <img
                          src={token.iconUrl}
                          alt={token.symbol}
                          width={36}
                          height={36}
                          className="w-9 h-9 rounded-full object-cover border border-[var(--border-subtle)] shrink-0 bg-white"
                        />
                      ) : (
                        <div className="w-9 h-9 rounded-full bg-[var(--brand-blue-tint)] text-[#0047FF] flex items-center justify-center font-mono text-xs font-bold shrink-0">
                          {token.symbol.slice(0, 3)}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-bold truncate">{token.symbol}</p>
                        <p className="text-xs text-[var(--text-muted)] truncate">{token.name}</p>
                      </div>
                    </div>

                    {token.navFeedAddress ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-lg bg-[var(--status-healthy-bg)] text-[var(--status-healthy)] shrink-0">
                        <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                        NAV Feed
                      </span>
                    ) : null}
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs font-mono tabular-nums bg-[var(--bg-elevated)] rounded-xl p-2.5">
                    <div>
                      <span className="font-sans text-[10px] uppercase tracking-wider text-[var(--text-muted)] block">
                        Multiplier
                      </span>
                      <span className="font-semibold text-[var(--text-primary)]">
                        {token.multiplier.toFixed(6)}x
                      </span>
                    </div>
                    <div>
                      <span className="font-sans text-[10px] uppercase tracking-wider text-[var(--text-muted)] block">
                        Supply ({token.decimals} dec)
                      </span>
                      <span className="font-semibold text-[var(--text-primary)]">
                        {token.totalSupply.toLocaleString("en-US", { maximumFractionDigits: 2 })}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[var(--text-muted)]">
                    <a
                      href={`https://basescan.org/token/${token.contractAddress}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-[#0047FF] hover:underline"
                    >
                      {shortenAddress(token.contractAddress, 5)}
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>

                    <div className="flex items-center gap-3">
                      {token.navFeedAddress ? (
                        <a
                          href={`https://basescan.org/address/${token.navFeedAddress}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:text-[#0047FF]"
                        >
                          Oracle
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      ) : null}
                      <a
                        href={token.prospectusUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:text-[#0047FF]"
                      >
                        <FileText className="w-3 h-3" aria-hidden="true" />
                        Prospectus
                      </a>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </SkeletonReveal>

          {filteredTokens.length > visibleCount ? (
            <div className="flex justify-center pt-1">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setVisibleCount((c) => c + 24)}
              >
                Show More ({filteredTokens.length - visibleCount} remaining)
              </Button>
            </div>
          ) : null}
        </div>

        {/* Right: Live Corporate Actions Feed */}
        <Card className="lg:col-span-4 p-5 space-y-4">
          <div className="space-y-1">
            <h3 className="text-sm font-bold inline-flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#0047FF]" aria-hidden="true" />
              Live Corporate Actions
            </h3>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Real-time dividend and split events from the Base Tokenized Stocks feed that drive
              B20 multiplier adjustments.
            </p>
          </div>

          <SkeletonReveal
            isLoading={isLoading}
            className="space-y-2.5"
            skeleton={
              <>
                {[0, 1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="p-3 rounded-xl bg-[var(--bg-elevated)] space-y-1.5"
                  >
                    <Skeleton className="h-3.5 w-24" />
                    <Skeleton className="h-3 w-40" />
                  </div>
                ))}
              </>
            }
          >
            <div className="space-y-2.5">
              {(data?.corporateActions ?? []).map((ca) => (
                <div
                  key={ca.id}
                  className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[#0047FF]">{ca.symbol}</span>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      {ca.status}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-[var(--text-primary)]">{ca.description}</p>
                  {ca.announcedAt ? (
                    <p className="text-[11px] text-[var(--text-muted)]">
                      Announced {formatShortDate(ca.announcedAt)}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          </SkeletonReveal>

          <p className="text-[11px] text-[var(--text-muted)] leading-relaxed pt-2 border-t border-[var(--border-subtle)]">
            Reference data only from Coinbase&apos;s public Base Tokenized Stocks feed. Active
            lending markets currently operate on Base Sepolia testnet. Not available to US users.
          </p>
        </Card>
      </div>
    </div>
  );
}
