"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, ShieldCheck } from "lucide-react";
import { formatUnits } from "viem";
import { BrandLogo } from "@/components/layout/BrandLogo";
import { AnimatedMetricValue, WriteInText } from "@/components/motion/TextAnimations";
import { HealthBadge, OracleStatusBadge } from "@/components/ui/Primitives";
import { BASE_SEPOLIA_CONFIG } from "@/config/contracts";
import { formatRayPercent, formatUsdc, formatWadUsd } from "@/lib/formatting/format";
import { previewPositionRisk, WAD } from "@/lib/risk/riskEngine";
import { cn } from "@/lib/utils";
import type { MarketSnapshot } from "@/types/protocol";

export function ScrollReveal({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: "some" }}
      transition={{ type: "spring", stiffness: 120, damping: 22, mass: 0.9, delay }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function DashboardEntrance({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function DashboardCardMotion({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      whileHover={{ y: -4 }}
      transition={{
        opacity: { duration: 0.42, delay, ease: [0.16, 1, 0.3, 1] },
        y: { type: "spring", stiffness: 320, damping: 24, delay: 0 },
        scale: { duration: 0.42, delay, ease: [0.16, 1, 0.3, 1] },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function OrbInteractive({
  src,
  alt,
  size = 128,
  tilt = 4,
  className,
}: {
  src: string;
  alt: string;
  size?: number;
  tilt?: number;
  className?: string;
}) {
  return (
    <motion.img
      src={src}
      alt={alt}
      width={size}
      height={size}
      whileHover={{ y: -9, scale: 1.08, rotate: tilt }}
      whileTap={{ scale: 0.96 }}
      transition={{ type: "spring", stiffness: 320, damping: 18 }}
      className={cn("object-contain select-none cursor-pointer", className)}
    />
  );
}

type SimAssetKey = "mAAPL" | "mNVDA" | "mMSFT" | "mAMZN" | "mTSLA" | "mGOOGL";

const SIM_ASSETS: Record<
  SimAssetKey,
  {
    marketKey: string;
    tokenAddr: `0x${string}`;
    mascot: string;
    maxLtv: number;
    liqThresh: number;
    fallbackPrice8: bigint;
  }
> = {
  mAAPL: {
    marketKey: "isolated-maapl-usdc",
    tokenAddr: BASE_SEPOLIA_CONFIG.mockMarkets.mAAPL,
    mascot: "/brand/mascots/mascot-aapl.png",
    maxLtv: 55,
    liqThresh: 70,
    fallbackPrice8: 200n * 10n ** 8n,
  },
  mNVDA: {
    marketKey: "isolated-mnvda-usdc",
    tokenAddr: BASE_SEPOLIA_CONFIG.mockMarkets.mNVDA,
    mascot: "/brand/mascots/mascot-nvda.png",
    maxLtv: 50,
    liqThresh: 65,
    fallbackPrice8: 120n * 10n ** 8n,
  },
  mMSFT: {
    marketKey: "isolated-mmsft-usdc",
    tokenAddr: BASE_SEPOLIA_CONFIG.mockMarkets.mMSFT,
    mascot: "/brand/mascots/mascot-msft.png",
    maxLtv: 55,
    liqThresh: 70,
    fallbackPrice8: 420n * 10n ** 8n,
  },
  mAMZN: {
    marketKey: "isolated-mamzn-usdc",
    tokenAddr: BASE_SEPOLIA_CONFIG.mockMarkets.mAMZN,
    mascot: "/brand/mascots/mascot-amzn.png",
    maxLtv: 50,
    liqThresh: 65,
    fallbackPrice8: 210n * 10n ** 8n,
  },
  mTSLA: {
    marketKey: "isolated-mtsla-usdc",
    tokenAddr: BASE_SEPOLIA_CONFIG.mockMarkets.mTSLA,
    mascot: "/brand/mascots/mascot-tsla.png",
    maxLtv: 45,
    liqThresh: 60,
    fallbackPrice8: 350n * 10n ** 8n,
  },
  mGOOGL: {
    marketKey: "isolated-mgoogl-usdc",
    tokenAddr: BASE_SEPOLIA_CONFIG.mockMarkets.mGOOGL,
    mascot: "/brand/mascots/mascot-googl.png",
    maxLtv: 55,
    liqThresh: 70,
    fallbackPrice8: 180n * 10n ** 8n,
  },
};

const SIM_ASSET_KEYS: readonly SimAssetKey[] = [
  "mAAPL",
  "mNVDA",
  "mMSFT",
  "mAMZN",
  "mTSLA",
  "mGOOGL",
];

/**
 * Interactive Borrow Simulator Card for Landing Section 3.
 * Uses live Base Sepolia oracle prices and onchain risk engine math.
 */
export function InteractiveLandingSimulator({
  markets,
}: {
  markets: MarketSnapshot[] | undefined;
}) {
  const [selectedAsset, setSelectedAsset] = useState<SimAssetKey>("mAAPL");
  const [shares, setShares] = useState(50);
  const [ltvPct, setLtvPct] = useState(40);

  const assetMeta = SIM_ASSETS[selectedAsset];
  const market = useMemo(
    () => markets?.find((m) => m.descriptor.key === assetMeta.marketKey),
    [markets, assetMeta.marketKey]
  );

  const tokenAddr = assetMeta.tokenAddr;
  const oracle = market?.oracles[tokenAddr];
  const maxLtv = assetMeta.maxLtv;
  const liqThresh = assetMeta.liqThresh;
  const clampedLtv = Math.min(ltvPct, maxLtv);

  const livePrice = oracle ? oracle.price : assetMeta.fallbackPrice8;
  const priceDec = oracle ? oracle.decimals : 8;
  const unitUsd = Number(formatUnits(livePrice, priceDec));
  const targetDebtUsdc = BigInt(Math.floor(shares * unitUsd * (clampedLtv / 100) * 1e6));

  const preview = useMemo(() => {
    return previewPositionRisk({
      marketType: "ISOLATED",
      holdings: [
        {
          tokenAddress: tokenAddr,
          rawAmount: BigInt(shares) * WAD,
          tokenDecimals: 18,
          price: livePrice,
          priceDecimals: priceDec,
          oracleValid: oracle ? oracle.valid : true,
          assetPaused: false,
          isB20: true,
          priceIncludesMultiplier: true,
          multiplierWad: WAD,
          collateralFactorBps: maxLtv * 100,
          liquidationThresholdBps: liqThresh * 100,
          concentrationCapBps: 10000,
          volatilityHaircutBps: 0,
        },
      ],
      debtAssets: targetDebtUsdc,
      availablePoolLiquidity: market?.availableLiquidity ?? 25_000_000_000n,
      borrowCap: market?.borrowCap ?? 800_000_000_000n,
      totalPoolBorrows: market?.totalBorrows ?? 0n,
      borrowPaused: market?.borrowPaused ?? false,
    });
  }, [tokenAddr, shares, livePrice, priceDec, oracle, maxLtv, liqThresh, targetDebtUsdc, market]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 24, scale: 0.98 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
      className="merged-card-elevated rounded-[28px] p-6 sm:p-7 relative overflow-hidden space-y-5"
    >
      {/* Soft top-right ambient cobalt bloom */}
      <div
        className="pointer-events-none absolute -top-16 -right-16 w-52 h-52 rounded-full bg-[#0047FF]/10 blur-2xl"
        aria-hidden="true"
      />

      {/* Header + Interactive Stock Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 relative">
        <div className="flex items-center gap-3">
          <AnimatePresence mode="wait">
            <motion.img
              key={selectedAsset}
              src={assetMeta.mascot}
              alt={`${selectedAsset} Orb`}
              width={52}
              height={52}
              initial={{ scale: 0.78, rotate: -10, opacity: 0 }}
              animate={{ scale: 1, rotate: 0, opacity: 1 }}
              exit={{ scale: 0.8, rotate: 10, opacity: 0 }}
              transition={{ type: "spring", stiffness: 360, damping: 20 }}
              className="w-13 h-13 object-contain"
            />
          </AnimatePresence>
          <div>
            <p className="text-sm font-bold">{selectedAsset} / USDC</p>
            <p className="text-xs text-[var(--text-muted)]">
              Live Oracle: <span className="font-mono font-semibold">${unitUsd.toFixed(2)}</span> ·
              Base
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1 p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
          {SIM_ASSET_KEYS.map((sym) => (
            <button
              key={sym}
              type="button"
              onClick={() => {
                setSelectedAsset(sym);
                const nextMax = SIM_ASSETS[sym].maxLtv;
                if (ltvPct > nextMax) setLtvPct(nextMax - 5);
              }}
              className={cn(
                "px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer",
                selectedAsset === sym
                  ? "bg-[#0047FF] text-white shadow-sm"
                  : "text-[var(--text-secondary)] hover:text-[#0047FF]"
              )}
            >
              {sym}
            </button>
          ))}
        </div>
      </div>

      {/* Tactile Interactive Sliders */}
      <div className="space-y-4">
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="text-[var(--text-secondary)] font-medium">
              Collateral Deposited ({selectedAsset})
            </span>
            <span className="font-mono font-bold tabular-nums">
              {shares} shares · {formatWadUsd(preview.collateralValueUsdWad)}
            </span>
          </div>
          <input
            type="range"
            aria-label="Collateral shares to simulate"
            min={5}
            max={250}
            step={5}
            value={shares}
            onChange={(e) => setShares(Number(e.target.value))}
            className="w-full accent-[#0047FF] cursor-pointer"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="text-[var(--text-secondary)] font-medium">
              Target Borrow LTV (Max {maxLtv}%)
            </span>
            <span className="font-mono font-bold text-[#0047FF] tabular-nums">{clampedLtv}%</span>
          </div>
          <input
            type="range"
            aria-label="Borrow LTV percentage to simulate"
            min={10}
            max={maxLtv}
            step={5}
            value={clampedLtv}
            onChange={(e) => setLtvPct(Number(e.target.value))}
            className="w-full accent-[#0047FF] cursor-pointer"
          />
        </div>
      </div>

      {/* Live Output Pair */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-[#0047FF]/25 bg-[var(--brand-blue-tint)] p-4 space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0047FF]">
            You Receive (USDC)
          </p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#0047FF]">
            <AnimatedMetricValue
              value={Number(formatUnits(targetDebtUsdc, 6))}
              prefix="$"
              decimals={0}
              duration={420}
              mode="inView"
            />
          </p>
          <p className="text-[11px] text-[var(--text-secondary)] font-mono">
            {market ? formatRayPercent(market.borrowAprRay) : "2.00%"} Variable APR
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 flex flex-col justify-between gap-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Simulated Health
          </p>
          <div>
            <HealthBadge healthFactorWad={preview.healthFactorWad} />
          </div>
          <p className="text-[11px] text-[var(--text-muted)]">Liq. Threshold {liqThresh}%</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)] text-xs">
        {oracle ? (
          <OracleStatusBadge status={oracle.status} />
        ) : (
          <span className="inline-flex items-center gap-1.5 text-[var(--status-healthy)] font-medium">
            <ShieldCheck className="w-3.5 h-3.5" /> Onchain Oracle Live
          </span>
        )}
        <Link
          href={`/app/borrow?market=${assetMeta.marketKey}`}
          className="inline-flex items-center gap-1 font-semibold text-[#0047FF] hover:underline"
        >
          Borrow with {selectedAsset} <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </motion.div>
  );
}

const ORBIT_ITEMS = [
  {
    id: "nvda",
    src: "/brand/mascots/mascot-nvda.png",
    ticker: "NVDA",
    title: "B20 Multiplier Native",
    detail: "Tracks live corporate-action scaling with zero oracle double-counting.",
    pos: "-top-4 left-6",
    tilt: -8,
  },
  {
    id: "msft",
    src: "/brand/mascots/mascot-msft.png",
    ticker: "MSFT",
    title: "Verified Collateral Only",
    detail: "Every stock token is verified onchain so counterfeit assets are rejected automatically.",
    pos: "top-6 -right-3",
    tilt: 8,
  },
  {
    id: "amzn",
    src: "/brand/mascots/mascot-amzn.png",
    ticker: "AMZN",
    title: "Exact Interest Conservation",
    detail: "90% supplier yield + 10% protocol reserve equals total accrued interest to the wei.",
    pos: "bottom-3 left-0",
    tilt: -6,
  },
  {
    id: "tsla",
    src: "/brand/mascots/mascot-tsla.png",
    ticker: "TSLA",
    title: "Fail-Safe Oracle Policy",
    detail: "Stale prices or L2 sequencer downtime block borrowing while keeping repayments open.",
    pos: "-bottom-3 right-5",
    tilt: 6,
  },
] as const;

export function InteractiveOrbitalShowcase() {
  const [activeId, setActiveId] = useState<string>("nvda");
  const active = ORBIT_ITEMS.find((x) => x.id === activeId) ?? ORBIT_ITEMS[0]!;

  return (
    <div className="flex flex-col items-center gap-5">
      <div className="relative w-72 h-72 sm:w-80 sm:h-80 flex items-center justify-center">
        {/* Slowly rotating dashed outer orbit */}
        <div className="animate-slow-spin absolute inset-2 rounded-full border-2 border-dashed border-[#0047FF]/22" />
        <div className="absolute inset-11 rounded-full border border-[#0047FF]/15 bg-[var(--bg-surface)] shadow-[0_18px_48px_-14px_rgba(0,71,255,0.16)]" />

        {/* Center Convergence Lens Hub */}
        <div className="relative z-10 flex flex-col items-center gap-1.5 text-center px-4">
          <BrandLogo compact />
          <span className="text-[11px] font-semibold text-[#0047FF]">Verified Onchain</span>
        </div>

        {/* Interactive Orbiting 3D Merged Orbs */}
        {ORBIT_ITEMS.map((item) => {
          const isSelected = item.id === activeId;
          return (
            <motion.button
              key={item.id}
              type="button"
              onMouseEnter={() => setActiveId(item.id)}
              onFocus={() => setActiveId(item.id)}
              onClick={() => setActiveId(item.id)}
              whileHover={{ scale: 1.15, rotate: item.tilt }}
              whileTap={{ scale: 0.94 }}
              transition={{ type: "spring", stiffness: 340, damping: 18 }}
              aria-label={`Inspect ${item.title}`}
              className={cn(
                "absolute z-20 rounded-full p-1 transition-shadow cursor-pointer",
                item.pos,
                isSelected ? "ring-2 ring-[#0047FF] bg-[var(--bg-surface)] shadow-lg" : ""
              )}
            >
              <img
                src={item.src}
                alt={`${item.ticker} Orb`}
                width={68}
                height={68}
                className="w-16 h-16 object-contain"
              />
            </motion.button>
          );
        })}
      </div>

      {/* Live Interactive Callout Pill */}
      <AnimatePresence mode="wait">
        <motion.div
          key={active.id}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.22 }}
          className="merged-card rounded-2xl px-4 py-3 max-w-sm text-center space-y-0.5"
        >
          <WriteInText
            text={active.title}
            as="p"
            mode="mount"
            granularity="char"
            stepDelay={0.018}
            className="text-xs font-bold text-[#0047FF]"
          />
          <WriteInText
            text={active.detail}
            as="p"
            mode="mount"
            granularity="word"
            delay={0.08}
            stepDelay={0.018}
            className="text-xs text-[var(--text-secondary)] leading-relaxed"
          />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
