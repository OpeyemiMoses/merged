"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { formatUnits } from "viem";
import { Skeleton, SkeletonReveal } from "@/components/ui/Primitives";
import { getAllowlistedAssetByAddress } from "@/config/assets";
import { useMarkets } from "@/hooks/useMergedData";
import { cn, getStockLogoForTokenAddress } from "@/lib/utils";
import type { StockSparklineItem } from "@/app/api/stocks/sparklines/route";

function MiniSparkline({
  points,
  direction,
  id,
}: {
  points: number[];
  direction: "up" | "down" | "flat";
  id: string;
}) {
  const width = 120;
  const height = 28;
  const padY = 3;

  const safePoints =
    points.length >= 2 ? points : direction === "down" ? [10, 9.8, 9.6, 9.4] : [10, 10.1, 10.2, 10.4];
  const min = Math.min(...safePoints);
  const max = Math.max(...safePoints);
  const span = max - min || 1;

  const coords = safePoints.map((val, i) => {
    const x = (i / (safePoints.length - 1)) * width;
    const y = height - padY - ((val - min) / span) * (height - padY * 2);
    return { x, y };
  });

  const linePath = coords
    .map((pt, i) => `${i === 0 ? "M" : "L"}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`)
    .join(" ");
  const areaPath = `${linePath} L${width},${height} L0,${height} Z`;

  const stroke =
    direction === "up" ? "#16A34A" : direction === "down" ? "#DC2626" : "#0047FF";
  const gradId = `spark-${id}`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-7 overflow-visible"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.22" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0.0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${gradId})`} />
      <path
        d={linePath}
        fill="none"
        stroke={stroke}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function LiveStockPriceRibbon() {
  const { data: markets, isLoading } = useMarkets();
  const [sparklines, setSparklines] = useState<Record<string, StockSparklineItem>>({});

  useEffect(() => {
    let active = true;
    const loadSparklines = async () => {
      try {
        const res = await fetch("/api/stocks/sparklines", { cache: "no-store" });
        if (!res.ok) return;
        const json = (await res.json()) as { items?: Record<string, StockSparklineItem> };
        if (active && json.items) {
          setSparklines(json.items);
        }
      } catch {
        // non-blocking
      }
    };
    void loadSparklines();
    const timer = window.setInterval(() => void loadSparklines(), 120_000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  const isolatedMarkets = (markets ?? []).filter(
    (m) => m.descriptor.marketType === "ISOLATED" && m.descriptor.isolatedCollateralAddress
  );

  return (
    <section aria-label="Live onchain stock prices" className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-[var(--text-secondary)] inline-flex items-center gap-2">
          <span className="relative flex h-2 w-2" aria-hidden="true">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--status-healthy)] opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--status-healthy)]" />
          </span>
          Live Stock Prices
        </p>
        <Link
          href="/app/borrow"
          className="text-xs font-semibold text-[#0047FF] inline-flex items-center gap-1 py-0.5 merged-underline-hover"
        >
          Borrow against any stock
          <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>

      <SkeletonReveal
        isLoading={isLoading || isolatedMarkets.length === 0}
        className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3"
        skeleton={
          <>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 space-y-2.5"
              >
                <div className="flex items-center gap-2.5">
                  <Skeleton className="w-8 h-8 rounded-full shrink-0" />
                  <div className="space-y-1.5 flex-1">
                    <Skeleton className="h-3.5 w-14" />
                    <Skeleton className="h-4 w-16" />
                  </div>
                </div>
                <Skeleton className="h-6 w-full rounded-lg" />
              </div>
            ))}
          </>
        }
      >
        {isolatedMarkets.map((m, idx) => {
          const addr = m.descriptor.isolatedCollateralAddress!;
          const cfg = getAllowlistedAssetByAddress(addr);
          const oracle = m.oracles[addr];
          const priceUsd =
            oracle && oracle.price > 0n
              ? Number(formatUnits(oracle.price, oracle.decimals))
              : null;
          const cleanTicker = (cfg?.symbol ?? "").replace(/^m/, "");
          const spark = sparklines[cleanTicker];
          const direction = spark?.direction ?? "flat";
          const changePct = spark?.changePct ?? null;

          return (
            <motion.div
              key={m.descriptor.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: idx * 0.04 }}
            >
              <Link
                href={`/app/borrow?market=${m.descriptor.key}`}
                className="group rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[#0047FF]/45 hover:-translate-y-0.5 px-3.5 py-3 flex flex-col gap-2.5 transition-all shadow-[0_8px_22px_-16px_rgba(0,71,255,0.28)]"
              >
                <div className="flex items-center gap-2.5">
                  <img
                    src={getStockLogoForTokenAddress(addr)}
                    alt={`${cleanTicker} logo`}
                    width={30}
                    height={30}
                    className="w-7.5 h-7.5 rounded-full object-contain shrink-0 group-hover:scale-105 transition-transform"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold tracking-tight text-[var(--text-primary)] truncate">
                        {cleanTicker}
                      </span>
                      {changePct !== null ? (
                        <span
                          className={cn(
                            "text-[10.5px] font-mono font-semibold tabular-nums shrink-0",
                            direction === "up"
                              ? "text-[#16A34A]"
                              : direction === "down"
                                ? "text-[#DC2626]"
                                : "text-[var(--text-muted)]"
                          )}
                        >
                          {changePct > 0 ? `+${changePct.toFixed(2)}%` : `${changePct.toFixed(2)}%`}
                        </span>
                      ) : null}
                    </div>
                    <p className="text-sm font-mono font-bold text-[var(--text-primary)] tabular-nums leading-tight mt-0.5">
                      {priceUsd !== null ? `$${priceUsd.toFixed(2)}` : "--"}
                    </p>
                  </div>
                </div>

                <MiniSparkline
                  id={cleanTicker}
                  points={spark?.points ?? []}
                  direction={direction}
                />
              </Link>
            </motion.div>
          );
        })}
      </SkeletonReveal>
    </section>
  );
}
