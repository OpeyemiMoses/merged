"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { formatUnits } from "viem";
import { Skeleton, SkeletonReveal } from "@/components/ui/Primitives";
import { getAllowlistedAssetByAddress } from "@/config/assets";
import { useMarkets } from "@/hooks/useMergedData";
import { formatBpsPercent } from "@/lib/formatting/format";
import { getMascotForTokenAddress } from "@/lib/utils";

export function LiveStockPriceRibbon() {
  const { data: markets, isLoading } = useMarkets();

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
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 flex items-center gap-3"
              >
                <Skeleton className="w-8 h-8 rounded-full shrink-0" />
                <div className="space-y-1.5 flex-1">
                  <Skeleton className="h-3.5 w-14" />
                  <Skeleton className="h-4 w-16" />
                </div>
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

          return (
            <motion.div
              key={m.descriptor.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: idx * 0.04 }}
            >
              <Link
                href={`/app/borrow?market=${m.descriptor.key}`}
                className="group rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[#0047FF]/45 hover:-translate-y-0.5 px-3.5 py-3 flex items-center gap-3 transition-all shadow-[0_8px_22px_-16px_rgba(0,71,255,0.28)]"
              >
                <img
                  src={getMascotForTokenAddress(addr)}
                  alt={`${cleanTicker} Orb`}
                  width={32}
                  height={32}
                  className="w-8 h-8 object-contain shrink-0 group-hover:scale-110 transition-transform"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-bold tracking-tight text-[var(--text-primary)] truncate">
                      {cleanTicker}
                    </span>
                    <span className="text-[10px] font-mono text-[var(--text-muted)] shrink-0">
                      {cfg ? `${formatBpsPercent(cfg.collateralFactorBps, 0)}` : ""}
                    </span>
                  </div>
                  <p className="text-sm font-mono font-bold text-[#0047FF] tabular-nums leading-tight mt-0.5">
                    {priceUsd !== null ? `$${priceUsd.toFixed(2)}` : "--"}
                  </p>
                </div>
              </Link>
            </motion.div>
          );
        })}
      </SkeletonReveal>
    </section>
  );
}
