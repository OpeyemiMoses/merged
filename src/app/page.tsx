"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Moon,
  ShieldCheck,
  Sun,
} from "lucide-react";
import { BrandLogo } from "@/components/layout/BrandLogo";
import {
  InteractiveLandingSimulator,
  InteractiveOrbitalShowcase,
  OrbInteractive,
  ScrollReveal,
} from "@/components/motion/MotionPrimitives";
import { useTheme } from "@/components/providers/AppProviders";
import { Button } from "@/components/ui/Primitives";
import { BASE_SEPOLIA_CONFIG } from "@/config/contracts";
import { useMarkets } from "@/hooks/useMergedData";
import { formatRayPercent, formatUsdc } from "@/lib/formatting/format";
import { getMascotForTokenAddress } from "@/lib/utils";

const FIVE_ORBS = [
  { ticker: "AAPL", status: "Live · mAAPL", live: true, tilt: -6, src: "/brand/mascots/mascot-aapl.png" },
  { ticker: "NVDA", status: "Live · mNVDA", live: true, tilt: 6, src: "/brand/mascots/mascot-nvda.png" },
  { ticker: "MSFT", status: "Allowlist Theme", live: false, tilt: -5, src: "/brand/mascots/mascot-msft.png" },
  { ticker: "AMZN", status: "Allowlist Theme", live: false, tilt: 6, src: "/brand/mascots/mascot-amzn.png" },
  { ticker: "TSLA", status: "Allowlist Theme", live: false, tilt: -6, src: "/brand/mascots/mascot-tsla.png" },
] as const;

export default function LandingPage() {
  const { theme, toggleTheme } = useTheme();
  const { data: markets, isLoading } = useMarkets();

  const liveStats = useMemo(() => {
    if (!markets || markets.length === 0) return null;
    let supplied = 0n;
    let available = 0n;
    let borrowed = 0n;
    for (const m of markets) {
      supplied += m.totalSupplierAssets;
      available += m.availableLiquidity;
      borrowed += m.totalBorrows;
    }
    return { supplied, available, borrowed, marketCount: markets.length };
  }, [markets]);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Sticky Floating-Glass Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)]/80 bg-[var(--bg-surface)]/82 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" aria-label="Merged Home" className="shrink-0">
            <BrandLogo />
          </Link>

          <nav
            aria-label="Primary landing navigation"
            className="hidden md:flex items-center gap-1 text-[13px] font-medium text-[var(--text-secondary)]"
          >
            {[
              ["/app/overview", "Overview"],
              ["/app/markets", "Markets"],
              ["/app/borrow", "Borrow"],
              ["/app/supply", "Supply"],
              ["/app/transparency", "Transparency"],
            ].map(([href, label]) => (
              <Link
                key={href}
                href={href!}
                className="px-3 py-1.5 rounded-full hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] transition-colors"
              >
                {label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
              className="p-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[#0047FF]/40 transition-colors cursor-pointer"
            >
              {theme === "light" ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-[var(--brand-blue-tint)] text-[#0047FF]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#0047FF] animate-pulse" aria-hidden="true" />
              Base Sepolia
            </span>
            <Link href="/app/overview">
              <Button size="sm">Launch App</Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* SECTION 1: Expressive Centered Hero with Playful Staggered 3D Orbs */}
        <section className="merged-hero-wash relative overflow-hidden pt-16 sm:pt-24 pb-16 sm:pb-20 px-4 sm:px-6">
          {/* Soft floating ambient radial aura */}
          <div
            className="pointer-events-none absolute top-24 left-1/2 -translate-x-1/2 w-[560px] h-[280px] rounded-full bg-[#0052FF]/10 blur-3xl"
            aria-hidden="true"
          />

          <div className="max-w-4xl mx-auto text-center space-y-6 relative">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[var(--bg-surface)]/90 border border-[var(--border-subtle)] shadow-sm text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0047FF]"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#0047FF]" />
              Base Stocks Maxxing · Programmable Stock Markets
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="font-display text-5xl sm:text-6xl lg:text-[68px] font-extrabold tracking-[-0.04em] leading-[1.01] text-[#0047FF]"
            >
              Your stocks.
              <br />
              Your liquidity.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="text-base sm:text-lg text-[var(--text-secondary)] max-w-xl mx-auto leading-relaxed"
            >
              Unlock USDC against allowlisted Coinbase B20 tokenized stocks on Base — without ever
              selling your long-term shares.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.22 }}
              className="flex flex-wrap items-center justify-center gap-3 pt-1"
            >
              <Link href="/app/borrow">
                <Button size="lg">
                  Launch App
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Button>
              </Link>
              <Link href="/app/markets">
                <Button size="lg" variant="secondary">
                  Explore Markets
                </Button>
              </Link>
            </motion.div>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="text-[11px] text-[var(--text-muted)]"
            >
              Base Sepolia Testnet (84532) · Unaudited prototype · Mock B20 test assets · Not available to US users
            </motion.p>

            {/* Staggered Spring-Animated Trio of Transparent 3D Merged Orbs */}
            <div className="pt-6 sm:pt-8 flex items-end justify-center max-w-2xl mx-auto">
              <motion.div
                initial={{ opacity: 0, y: 36, rotate: -10, scale: 0.85 }}
                animate={{ opacity: 1, y: 0, rotate: -5, scale: 1 }}
                transition={{ type: "spring", stiffness: 200, damping: 18, delay: 0.22 }}
                className="w-28 sm:w-44 -mr-4 sm:-mr-3"
              >
                <OrbInteractive
                  src="/brand/mascots/mascot-nvda.png"
                  alt="NVDA Merged Orb"
                  size={180}
                  tilt={-9}
                  className="w-full h-auto drop-shadow-[0_22px_28px_rgba(0,71,255,0.16)]"
                />
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 42, scale: 0.82 }}
                animate={{ opacity: 1, y: -12, scale: 1 }}
                transition={{ type: "spring", stiffness: 220, damping: 18, delay: 0.14 }}
                className="w-36 sm:w-52 z-10"
              >
                <OrbInteractive
                  src="/brand/mascots/mascot-msft.png"
                  alt="MSFT Merged Orb"
                  size={212}
                  tilt={4}
                  className="w-full h-auto drop-shadow-[0_28px_34px_rgba(0,71,255,0.24)]"
                />
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 36, rotate: 10, scale: 0.85 }}
                animate={{ opacity: 1, y: 0, rotate: 5, scale: 1 }}
                transition={{ type: "spring", stiffness: 200, damping: 18, delay: 0.28 }}
                className="w-28 sm:w-44 -ml-4 sm:-ml-3"
              >
                <OrbInteractive
                  src="/brand/mascots/mascot-amzn.png"
                  alt="AMZN Merged Orb"
                  size={180}
                  tilt={9}
                  className="w-full h-auto drop-shadow-[0_22px_28px_rgba(0,71,255,0.16)]"
                />
              </motion.div>
            </div>
          </div>
        </section>

        {/* SECTION 2: Full-Bleed Base Cobalt Blue Live Stats Strip */}
        <section className="merged-blue-band py-9 px-4 sm:px-6">
          <ScrollReveal className="max-w-6xl mx-auto grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-0 lg:divide-x lg:divide-white/20">
            <div className="lg:px-6 space-y-1">
              <p className="font-display text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-white">
                {isLoading || !liveStats ? "…" : formatUsdc(liveStats.supplied, 0)}
              </p>
              <p className="text-xs text-white/80">Total Supplied (Base Sepolia)</p>
            </div>
            <div className="lg:px-6 space-y-1">
              <p className="font-display text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-white">
                {isLoading || !liveStats ? "…" : formatUsdc(liveStats.available, 0)}
              </p>
              <p className="text-xs text-white/80">Available Free USDC</p>
            </div>
            <div className="lg:px-6 space-y-1">
              <p className="font-display text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-white">
                {liveStats ? liveStats.marketCount : 3}
              </p>
              <p className="text-xs text-white/80">Live Markets (2 Isolated · 1 Portfolio)</p>
            </div>
            <div className="lg:px-6 space-y-1">
              <p className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                Open-Ended
              </p>
              <p className="text-xs text-white/80">No maturity date · Zero late fees</p>
            </div>
          </ScrollReveal>
        </section>

        {/* SECTION 3: Split Feature Band with LIVE Interactive Borrow Simulator (Pure White) */}
        <section className="bg-[var(--bg-surface)] py-20 sm:py-28 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <ScrollReveal className="lg:col-span-5 space-y-6">
              <div className="space-y-3">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#0047FF]">
                  Interactive Risk Preview
                </p>
                <h2 className="font-display text-3xl sm:text-[42px] font-extrabold tracking-[-0.035em] leading-[1.06]">
                  Know what
                  <br />
                  you&apos;re
                  <br />
                  borrowing.
                </h2>
                <p className="text-sm sm:text-[15px] text-[var(--text-secondary)] leading-relaxed">
                  Drag the sliders to test live Base Sepolia collateral limits. Every health check
                  is mirrored from Solidity and enforced strictly onchain.
                </p>
              </div>

              <ul className="divide-y divide-[var(--border-subtle)] text-xs">
                <li className="py-3 flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#0047FF] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-[var(--text-primary)]">Strict B20 Allowlist</p>
                    <p className="text-[var(--text-secondary)] mt-0.5">
                      Verified by contract address — fake tickers are rejected automatically.
                    </p>
                  </div>
                </li>
                <li className="py-3 flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#0047FF] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-[var(--text-primary)]">Chainlink + Sequencer Guard</p>
                    <p className="text-[var(--text-secondary)] mt-0.5">
                      Stale feeds or sequencer outages block risky borrows while preserving repayment.
                    </p>
                  </div>
                </li>
                <li className="py-3 flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#0047FF] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-[var(--text-primary)]">Zero-Dust Settlement</p>
                    <p className="text-[var(--text-secondary)] mt-0.5">
                      One-click <code className="font-mono">repayMax()</code> clears exact accrued debt to zero.
                    </p>
                  </div>
                </li>
              </ul>

              <div>
                <Link href="/app/borrow">
                  <Button size="md">Open Borrow Workspace</Button>
                </Link>
              </div>
            </ScrollReveal>

            <div className="lg:col-span-7">
              <InteractiveLandingSimulator markets={markets} />
            </div>
          </div>
        </section>

        {/* SECTION 4: 3-Card Mode Showcase (Ice-Mist Band) */}
        <section className="merged-mist-band py-20 sm:py-28 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto space-y-11">
            <ScrollReveal className="max-w-2xl space-y-3">
              <h2 className="font-display text-3xl sm:text-[42px] font-extrabold tracking-[-0.035em] leading-[1.08]">
                Start with one stock.
                <br />
                Or merge your portfolio.
              </h2>
              <p className="text-sm sm:text-[15px] text-[var(--text-secondary)] leading-relaxed">
                Keep risk cleanly isolated inside single-stock pools or combine multiple B20 stocks
                into one unified account with 60% concentration caps.
              </p>
              <Link
                href="/app/markets"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0047FF] hover:underline"
              >
                Compare market architecture <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </ScrollReveal>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  src: "/brand/mascots/mascot-aapl.png",
                  tilt: -7,
                  title: "Isolated Stock Pools",
                  desc: "One allowlisted B20 asset paired with its own USDC pool, independent LTV, borrow cap, and pause controls.",
                },
                {
                  src: "/brand/mascots/mascot-nvda.png",
                  tilt: 7,
                  title: "B20 Multiplier Native",
                  desc: "Reads corporate-action multipliers and share-equivalent balances without double-counting Chainlink total-return feeds.",
                },
                {
                  src: "/brand/mascots/mascot-msft.png",
                  tilt: -6,
                  title: "Unified Portfolio Credit",
                  desc: "Deposit multiple B20 stocks in one portfolio governed by per-asset LTVs, a 60% concentration cap, and full-portfolio checks.",
                },
              ].map((card, idx) => (
                <ScrollReveal key={card.title} delay={idx * 0.08}>
                  <div className="merged-card merged-card-interactive rounded-[28px] p-7 h-full flex flex-col items-start gap-5">
                    <div className="w-full flex justify-center py-3">
                      <OrbInteractive
                        src={card.src}
                        alt={card.title}
                        size={120}
                        tilt={card.tilt}
                        className="w-28 h-28 drop-shadow-[0_14px_20px_rgba(0,71,255,0.14)]"
                      />
                    </div>
                    <div className="space-y-2">
                      <h3 className="font-display text-lg font-bold">{card.title}</h3>
                      <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                        {card.desc}
                      </p>
                    </div>
                  </div>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 5: Split Feature Band — "Hold your upside. Unlock real USDC." (Pure White) */}
        <section className="bg-[var(--bg-surface)] py-20 sm:py-28 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <ScrollReveal className="lg:col-span-5 space-y-5">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#0047FF]">
                Open-Ended Credit
              </p>
              <h2 className="font-display text-3xl sm:text-[42px] font-extrabold tracking-[-0.035em] leading-[1.08]">
                Hold your upside.
                <br />
                Unlock real USDC.
              </h2>
              <p className="text-sm sm:text-[15px] text-[var(--text-secondary)] leading-relaxed">
                Don&apos;t interrupt a long-term stock position just to access working liquidity.
                Keep your exposure intact and settle whenever it fits your timeline.
              </p>
              <div>
                <Link href="/app/borrow">
                  <Button size="md">Calculate Borrow Power</Button>
                </Link>
              </div>
            </ScrollReveal>

            <ScrollReveal delay={0.1} className="lg:col-span-7">
              <div className="merged-card-elevated merged-card-interactive rounded-[28px] p-7 sm:p-9 space-y-6 relative overflow-hidden">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <BrandLogo compact />
                    <div>
                      <p className="text-xs font-bold">PositionManager.sol</p>
                      <p className="text-[11px] text-[var(--text-muted)] font-mono">
                        Base Sepolia · Open-Ended Loan Semantics
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] font-mono font-semibold px-3 py-1 rounded-full bg-[var(--brand-blue-tint)] text-[#0047FF]">
                    0% Late Penalty
                  </span>
                </div>

                <blockquote className="font-display text-xl sm:text-2xl font-bold tracking-tight leading-snug">
                  &ldquo;Repay partially anytime to trim debt, or hit{" "}
                  <span className="text-[#0047FF] font-mono">repayMax()</span> to clear exact
                  accrued interest to zero and unlock 100% of your B20 shares.&rdquo;
                </blockquote>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
                  <span>Health Factor enforced atomically on every borrow &amp; withdrawal</span>
                  <a
                    href={`https://sepolia.basescan.org/address/${BASE_SEPOLIA_CONFIG.contracts.positionManager}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[#0047FF] font-semibold hover:underline"
                  >
                    Verify on BaseScan <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </section>

        {/* SECTION 6: Full-Bleed Base Cobalt Blue Split Band — "One risk engine. Three live pools." */}
        <section className="merged-blue-band py-20 sm:py-28 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <ScrollReveal className="lg:col-span-5 space-y-5">
              <h2 className="font-display text-3xl sm:text-[42px] font-extrabold tracking-[-0.035em] leading-[1.08] text-white">
                One risk engine.
                <br />
                Three live pools.
              </h2>
              <p className="text-sm sm:text-[15px] text-white/80 leading-relaxed">
                Each market runs its own dedicated USDC pool and ERC-4626{" "}
                <code className="font-mono text-white">SupplyVault</code> — keeping supplier yield
                100% backed by real borrower interest.
              </p>
              <div>
                <Link href="/app/supply">
                  <Button size="md" variant="white">
                    Supply USDC Liquidity
                  </Button>
                </Link>
              </div>
            </ScrollReveal>

            <div className="lg:col-span-7 space-y-3.5">
              {(markets ?? []).map((m, i) => (
                <ScrollReveal key={m.descriptor.id} delay={i * 0.08}>
                  <Link
                    href={`/app/markets/${m.descriptor.key}`}
                    className="group block rounded-2xl bg-white text-[#0A1024] px-5 py-4 shadow-[0_14px_34px_-12px_rgba(0,0,0,0.28)] hover:-translate-y-1 hover:shadow-[0_22px_44px_-14px_rgba(0,0,0,0.36)] transition-all duration-200"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <img
                          src={getMascotForTokenAddress(m.descriptor.isolatedCollateralAddress)}
                          alt={m.descriptor.name}
                          width={46}
                          height={46}
                          className="w-11 h-11 object-contain shrink-0 group-hover:scale-110 group-hover:rotate-3 transition-transform duration-200"
                        />
                        <div className="min-w-0">
                          <p className="font-display text-sm font-bold truncate">
                            {m.descriptor.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            {m.descriptor.marketType} · Free Liquidity
                          </p>
                        </div>
                      </div>
                      <div className="text-right font-mono tabular-nums shrink-0">
                        <p className="text-base font-extrabold text-[#0047FF]">
                          {formatUsdc(m.availableLiquidity, 0)}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {formatRayPercent(m.borrowAprRay)} Borrow ·{" "}
                          {formatRayPercent(m.supplyAprRay)} Supply
                        </p>
                      </div>
                    </div>
                  </Link>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 7: 3-Card Split-Top Live Market Showcase (Ice-Mist Band) */}
        <section className="merged-mist-band py-20 sm:py-28 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto space-y-9">
            <ScrollReveal className="flex flex-wrap items-end justify-between gap-4">
              <div className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#0047FF]">
                  Live Base Sepolia Markets
                </p>
                <h2 className="font-display text-3xl sm:text-[42px] font-extrabold tracking-[-0.035em]">
                  Markets built for real collateral.
                </h2>
              </div>
              <Link
                href="/app/markets"
                className="text-xs font-bold text-[#0047FF] hover:underline inline-flex items-center gap-1"
              >
                See all markets <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </ScrollReveal>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {(markets ?? []).map((m, idx) => {
                const badgeText = m.descriptor.key.includes("aapl")
                  ? "55% LTV"
                  : m.descriptor.key.includes("nvda")
                    ? "50% LTV"
                    : "60% Cap";
                return (
                  <ScrollReveal key={m.descriptor.id} delay={idx * 0.08}>
                    <div className="merged-card merged-card-interactive rounded-[28px] overflow-hidden flex flex-col h-full">
                      <div className="merged-card-top-wash h-44 flex items-center justify-center relative px-6">
                        <OrbInteractive
                          src={getMascotForTokenAddress(m.descriptor.isolatedCollateralAddress)}
                          alt={m.descriptor.name}
                          size={116}
                          tilt={idx % 2 === 0 ? -6 : 6}
                          className="w-28 h-28 drop-shadow-[0_16px_22px_rgba(0,71,255,0.16)]"
                        />
                        <span className="absolute top-4 right-4 text-[11px] font-mono font-bold px-3 py-1 rounded-full bg-[var(--bg-surface)] text-[#0047FF] border border-[var(--border-subtle)] shadow-sm">
                          {badgeText}
                        </span>
                      </div>

                      <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                        <div className="space-y-2">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                            {m.descriptor.marketType} · Test Asset
                          </p>
                          <h3 className="font-display text-lg font-bold">{m.descriptor.name}</h3>
                          <p className="text-xs text-[var(--text-secondary)] font-mono tabular-nums">
                            Available: {formatUsdc(m.availableLiquidity)} · Borrow{" "}
                            {formatRayPercent(m.borrowAprRay)} APR
                          </p>
                        </div>

                        <Link href={`/app/borrow?market=${m.descriptor.key}`} className="block">
                          <button
                            type="button"
                            className="w-full py-2.5 px-4 rounded-full bg-[var(--brand-blue-tint)] hover:bg-[#0047FF] text-[#0047FF] hover:text-white text-xs font-bold transition-all active:scale-[0.98] cursor-pointer"
                          >
                            Borrow Against Collateral
                          </button>
                        </Link>
                      </div>
                    </div>
                  </ScrollReveal>
                );
              })}
            </div>

            <p className="text-[11px] text-[var(--text-muted)]">
              Live Base Sepolia testnet reads (chainId 84532). Mock B20 tokens are test assets — not
              real equities.
            </p>
          </div>
        </section>

        {/* SECTION 8: Interactive Orbital Verification Band (Pure White) */}
        <section className="bg-[var(--bg-surface)] py-20 sm:py-28 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <ScrollReveal className="lg:col-span-5 space-y-5">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#0047FF]">
                Security &amp; Invariants
              </p>
              <h2 className="font-display text-3xl sm:text-[42px] font-extrabold tracking-[-0.035em] leading-[1.08]">
                Every invariant.
                <br />
                Verified onchain.
              </h2>
              <p className="text-sm sm:text-[15px] text-[var(--text-secondary)] leading-relaxed">
                Hover or tap any orbiting Merged Orb to inspect the accounting and oracle guards
                verified across 2,048 Foundry stateful calls and live Base Sepolia tests.
              </p>
              <div>
                <Link href="/app/transparency">
                  <Button size="md">Inspect Transparency Report</Button>
                </Link>
              </div>
            </ScrollReveal>

            <ScrollReveal delay={0.1} className="lg:col-span-7 flex justify-center">
              <InteractiveOrbitalShowcase />
            </ScrollReveal>
          </div>
        </section>

        {/* SECTION 9: Full-Bleed Base Cobalt Blue 3-Card Visual Showcase */}
        <section className="merged-blue-band py-20 sm:py-28 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto space-y-11">
            <ScrollReveal className="max-w-2xl space-y-2.5">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/75">
                Protocol Mechanics
              </p>
              <h2 className="font-display text-3xl sm:text-[42px] font-extrabold tracking-[-0.035em] leading-[1.08] text-white">
                Stocks. Credit.
                <br />
                And onchain clarity.
              </h2>
              <p className="text-sm sm:text-[15px] text-white/80">
                Real lending primitives from top to bottom — zero fabricated yield or hidden queues.
              </p>
            </ScrollReveal>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <ScrollReveal delay={0.04} className="space-y-4">
                <div className="h-60 rounded-[28px] bg-white/10 border border-white/20 flex items-center justify-center p-6 overflow-hidden hover:bg-white/14 transition-colors">
                  <div className="flex items-end -space-x-5">
                    <OrbInteractive src="/brand/mascots/mascot-aapl.png" alt="AAPL" size={96} tilt={-8} className="w-24 h-24" />
                    <OrbInteractive src="/brand/mascots/mascot-msft.png" alt="MSFT" size={116} tilt={4} className="w-28 h-28 -translate-y-2 z-10" />
                    <OrbInteractive src="/brand/mascots/mascot-amzn.png" alt="AMZN" size={96} tilt={8} className="w-24 h-24" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <h3 className="font-display text-lg font-bold text-white">ERC-4626 Supply Vaults</h3>
                  <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
                    Suppliers receive composable vault shares accruing 90% of realized borrower
                    interest, bounded strictly by free liquidity.
                  </p>
                </div>
              </ScrollReveal>

              <ScrollReveal delay={0.12} className="space-y-4">
                <div className="h-60 rounded-[28px] bg-white text-[#0A1024] p-5 flex flex-col justify-between shadow-[0_22px_48px_-14px_rgba(0,0,0,0.34)] hover:-translate-y-1 transition-transform">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs bg-[#F4F7FF] rounded-xl px-3.5 py-2 font-mono">
                      <span className="font-sans text-slate-500">0% Utilization</span>
                      <span className="font-bold text-[#0047FF]">2.00% APR</span>
                    </div>
                    <div className="flex items-center justify-between text-xs bg-[#EBF1FF] rounded-xl px-3.5 py-2 font-mono">
                      <span className="font-sans text-slate-700 font-medium">80% Optimal Kink</span>
                      <span className="font-bold text-[#0047FF]">10.00% APR</span>
                    </div>
                    <div className="flex items-center justify-between text-xs bg-[#F4F7FF] rounded-xl px-3.5 py-2 font-mono">
                      <span className="font-sans text-slate-500">100% Utilization</span>
                      <span className="font-bold text-slate-900">46.00% APR</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-center gap-3">
                    <OrbInteractive src="/brand/mascots/mascot-tsla.png" alt="TSLA" size={54} tilt={-8} className="w-13 h-13" />
                    <OrbInteractive src="/brand/mascots/mascot-nvda.png" alt="NVDA" size={54} tilt={8} className="w-13 h-13" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <h3 className="font-display text-lg font-bold text-white">Kinked Utilization Rates</h3>
                  <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
                    Fixed-point RAY interest accrual before every state change — honest APR vs.
                    estimated APY labeling everywhere.
                  </p>
                </div>
              </ScrollReveal>

              <ScrollReveal delay={0.2} className="space-y-4">
                <div className="h-60 rounded-[28px] bg-white/10 border border-white/20 flex items-center justify-center p-6 overflow-hidden hover:bg-white/14 transition-colors">
                  <div className="flex items-end -space-x-5">
                    <OrbInteractive src="/brand/mascots/mascot-nvda.png" alt="NVDA" size={96} tilt={-8} className="w-24 h-24" />
                    <OrbInteractive src="/brand/mascots/mascot-tsla.png" alt="TSLA" size={116} tilt={4} className="w-28 h-28 -translate-y-2 z-10" />
                    <OrbInteractive src="/brand/mascots/mascot-aapl.png" alt="AAPL" size={96} tilt={8} className="w-24 h-24" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <h3 className="font-display text-lg font-bold text-white">Fail-Safe Oracle Policy</h3>
                  <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
                    Stale feeds, corporate-action halts, or sequencer downtime fail closed on new
                    borrows while keeping repayments open.
                  </p>
                </div>
              </ScrollReveal>
            </div>
          </div>
        </section>

        {/* SECTION 10: 5-Mascot Playful Lineup Band (Pure White) */}
        <section className="bg-[var(--bg-surface)] py-20 sm:py-24 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto space-y-10">
            <ScrollReveal className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#0047FF]">
                  The Merged Orbs
                </p>
                <h2 className="font-display text-2xl sm:text-4xl font-extrabold tracking-[-0.035em]">
                  Five stock themes. One unified protocol.
                </h2>
              </div>
              <Link href="/app/markets">
                <Button size="sm">Explore Markets</Button>
              </Link>
            </ScrollReveal>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-6">
              {FIVE_ORBS.map((orb, idx) => (
                <ScrollReveal key={orb.ticker} delay={idx * 0.06}>
                  <div className="flex flex-col items-center text-center gap-2.5 p-3 rounded-2xl hover:bg-[var(--bg-canvas)] transition-colors">
                    <OrbInteractive
                      src={orb.src}
                      alt={`${orb.ticker} Merged Orb`}
                      size={116}
                      tilt={orb.tilt}
                      className="w-24 h-24 sm:w-28 sm:h-28 drop-shadow-[0_14px_18px_rgba(0,71,255,0.12)]"
                    />
                    <span className="font-mono text-sm font-bold">{orb.ticker}</span>
                    <span
                      className={
                        orb.live
                          ? "text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[var(--status-healthy-bg)] text-[var(--status-healthy)]"
                          : "text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[var(--bg-elevated)] text-[var(--text-muted)]"
                      }
                    >
                      {orb.status}
                    </span>
                  </div>
                </ScrollReveal>
              ))}
            </div>

            <p className="text-[11px] text-[var(--text-muted)]">
              mAAPL and mNVDA are live clearly labeled Base Sepolia test assets. MSFT, AMZN, and
              TSLA represent collateral themes planned for verified B20 allowlisting.
            </p>
          </div>
        </section>

        {/* SECTION 11: Compact Full-Bleed Base Cobalt Blue Final CTA Strip */}
        <section className="merged-blue-band py-16 px-4 sm:px-6">
          <ScrollReveal className="max-w-6xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/75">
                Base Sepolia Live · Chain ID 84532
              </p>
              <h2 className="font-display text-2xl sm:text-4xl font-extrabold tracking-[-0.035em] text-white">
                Your stock-backed liquidity
                <br />
                starts here.
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Link href="/app/overview">
                <Button size="lg" variant="white">
                  Launch App
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
              <Link href="/app/transparency">
                <button
                  type="button"
                  className="px-5 py-2.5 rounded-full border border-white/35 text-white hover:bg-white/12 active:scale-[0.97] text-sm font-semibold transition-all cursor-pointer"
                >
                  Inspect Contracts
                </button>
              </Link>
            </div>
          </ScrollReveal>
        </section>
      </main>

      {/* SECTION 12: DISTINCT ORIGINAL MERGED INSTITUTIONAL OBSIDIAN FOOTER */}
      <footer className="bg-[#090C14] text-slate-400 border-t-2 border-[#0047FF]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
            <div className="md:col-span-5 space-y-4">
              <BrandLogo forceVariant="dark" />
              <p className="text-xs leading-relaxed max-w-sm text-slate-400">
                Non-custodial, open-ended lending infrastructure for Coinbase B20 tokenized stocks
                on Base. Borrow USDC transparently without selling long-term equity exposure.
              </p>
              <div className="inline-flex items-center gap-2 text-[11px] font-mono px-3 py-1 rounded-full bg-white/5 border border-white/10 text-slate-300">
                <ShieldCheck className="w-3.5 h-3.5 text-[#3B82F6]" />
                Base Sepolia Testnet · Chain ID 84532
              </div>
            </div>

            <div className="md:col-span-2 space-y-3 text-xs">
              <p className="font-semibold text-white uppercase tracking-wider text-[11px]">
                Application
              </p>
              <ul className="space-y-2">
                <li>
                  <Link href="/app/overview" className="hover:text-white transition-colors">
                    Overview
                  </Link>
                </li>
                <li>
                  <Link href="/app/markets" className="hover:text-white transition-colors">
                    Markets
                  </Link>
                </li>
                <li>
                  <Link href="/app/borrow" className="hover:text-white transition-colors">
                    Borrow
                  </Link>
                </li>
                <li>
                  <Link href="/app/supply" className="hover:text-white transition-colors">
                    Supply Vaults
                  </Link>
                </li>
              </ul>
            </div>

            <div className="md:col-span-2 space-y-3 text-xs">
              <p className="font-semibold text-white uppercase tracking-wider text-[11px]">
                Account
              </p>
              <ul className="space-y-2">
                <li>
                  <Link href="/app/portfolio" className="hover:text-white transition-colors">
                    Portfolio
                  </Link>
                </li>
                <li>
                  <Link href="/app/activity" className="hover:text-white transition-colors">
                    Onchain Activity
                  </Link>
                </li>
                <li>
                  <Link href="/app/transparency" className="hover:text-white transition-colors">
                    Transparency
                  </Link>
                </li>
              </ul>
            </div>

            <div className="md:col-span-3 space-y-3 text-xs">
              <p className="font-semibold text-white uppercase tracking-wider text-[11px]">
                Verification
              </p>
              <ul className="space-y-2">
                <li>
                  <a
                    href={`https://sepolia.basescan.org/address/${BASE_SEPOLIA_CONFIG.contracts.marketRegistry}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 hover:text-white transition-colors"
                  >
                    MarketRegistry (BaseScan) <ExternalLink className="w-3 h-3" />
                  </a>
                </li>
                <li>
                  <a
                    href="https://github.com/OpeyemiMoses/merged"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 hover:text-white transition-colors"
                  >
                    GitHub Repository <ExternalLink className="w-3 h-3" />
                  </a>
                </li>
                <li>
                  <a
                    href="https://www.base.org/stocksmaxxing"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 hover:text-white transition-colors"
                  >
                    Base Stocks Maxxing <ExternalLink className="w-3 h-3" />
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[11px] text-slate-500">
            <p>
              Hackathon prototype (unaudited). Do not treat as production-ready, insured, or legally
              approved. Not available to US users.
            </p>
            <p className="font-mono shrink-0">Merged · Base Sepolia</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
