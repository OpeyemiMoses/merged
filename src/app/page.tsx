"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock,
  Droplets,
  ExternalLink,
  Gauge,
  Layers,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  Wallet,
} from "lucide-react";
import { BrandLogo } from "@/components/layout/BrandLogo";
import { BlueDottedParticles } from "@/components/motion/BlueDottedParticles";
import {
  InteractiveLandingSimulator,
  InteractiveOrbitalShowcase,
  OrbInteractive,
  ScrollReveal,
} from "@/components/motion/MotionPrimitives";
import { useTheme } from "@/components/providers/AppProviders";
import { Button, GitHubIcon } from "@/components/ui/Primitives";
import { BASE_SEPOLIA_CONFIG } from "@/config/contracts";
import { useMarkets } from "@/hooks/useMergedData";
import { formatRayPercent, formatUsdc } from "@/lib/formatting/format";
import { getMascotForTokenAddress } from "@/lib/utils";

const FIVE_ORBS = [
  { ticker: "AAPL", status: "Live", live: true, tilt: -6, src: "/brand/mascots/mascot-aapl.png" },
  { ticker: "NVDA", status: "Live", live: true, tilt: 6, src: "/brand/mascots/mascot-nvda.png" },
  { ticker: "MSFT", status: "Coming soon", live: false, tilt: -5, src: "/brand/mascots/mascot-msft.png" },
  { ticker: "AMZN", status: "Coming soon", live: false, tilt: 6, src: "/brand/mascots/mascot-amzn.png" },
  { ticker: "TSLA", status: "Coming soon", live: false, tilt: -6, src: "/brand/mascots/mascot-tsla.png" },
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
    <div className="h-dvh overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)] relative">
      <BlueDottedParticles density={42} />

      {/* Fixed Transparent Top Navigation with Landing Section Jumps */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-transparent">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-20 flex md:grid md:grid-cols-[1fr_auto_1fr] items-center justify-between gap-4">
          <div className="flex items-center justify-start">
            <a href="#top" aria-label="Merged Home" className="shrink-0">
              <BrandLogo />
            </a>
          </div>

          <nav
            aria-label="Landing page sections"
            className="hidden md:flex items-center justify-center gap-7 text-sm font-medium text-[var(--text-secondary)]"
          >
            {[
              { href: "#simulator", label: "Simulator", icon: Gauge },
              { href: "#how-it-works", label: "How It Works", icon: Layers },
              { href: "#pools", label: "Pools", icon: Droplets },
              { href: "#markets", label: "Markets", icon: BarChart3 },
              { href: "#security", label: "Security", icon: ShieldCheck },
              { href: "#stocks", label: "Stocks", icon: Sparkles },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  className="inline-flex items-center gap-1.5 py-1.5 merged-underline-hover hover:text-[#0047FF] transition-colors"
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </a>
              );
            })}
          </nav>

          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
              className="p-2 rounded-xl text-[var(--text-secondary)] hover:text-[#0047FF] transition-colors cursor-pointer"
            >
              {theme === "light" ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
            <Link href="/app/overview">
              <Button size="sm">Launch App</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Scrollable Viewport with Smooth Top Alpha Fade under Fixed Transparent Nav */}
      <div className="merged-top-fade-scroll relative z-10 flex flex-col">
        <main id="top" className="flex-1">
          {/* SECTION 1: Expressive Centered Hero with Playful Staggered 3D Orbs */}
          <section className="merged-hero-wash relative overflow-hidden pt-36 sm:pt-44 pb-16 sm:pb-20 px-4 sm:px-6">
          {/* Soft floating ambient radial aura */}
          <div
            className="pointer-events-none absolute top-24 left-1/2 -translate-x-1/2 w-[560px] h-[280px] rounded-full bg-[#0052FF]/10 blur-3xl"
            aria-hidden="true"
          />

          <div className="max-w-4xl mx-auto text-center space-y-6 relative">
            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
              className="font-display text-5xl sm:text-6xl lg:text-[68px] font-extrabold tracking-[-0.04em] leading-[1.01] text-[#0047FF]"
            >
              Your stocks.
              <br />
              Your liquidity.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
              className="text-base sm:text-lg text-[var(--text-secondary)] max-w-xl mx-auto leading-relaxed"
            >
              Unlock USDC against tokenized stocks on Base without ever selling your long-term
              shares.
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

            {/* Staggered Gently Floating Trio of 3D Merged Orbs */}
            <div className="pt-8 sm:pt-10 flex items-end justify-center max-w-2xl mx-auto">
              <motion.div
                initial={{ opacity: 0, y: 36, rotate: -10, scale: 0.85 }}
                animate={{ opacity: 1, y: 0, rotate: -5, scale: 1 }}
                transition={{ type: "spring", stiffness: 150, damping: 18, delay: 0.22 }}
                className="w-28 sm:w-44 -mr-4 sm:-mr-3"
              >
                <div className="animate-orb-float-slow">
                  <OrbInteractive
                    src="/brand/mascots/mascot-nvda.png"
                    alt="NVDA Merged Orb"
                    size={180}
                    tilt={-9}
                    className="w-full h-auto drop-shadow-[0_22px_28px_rgba(0,71,255,0.16)]"
                  />
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 42, scale: 0.82 }}
                animate={{ opacity: 1, y: -12, scale: 1 }}
                transition={{ type: "spring", stiffness: 165, damping: 18, delay: 0.14 }}
                className="w-36 sm:w-52 z-10"
              >
                <div className="animate-orb-float">
                  <OrbInteractive
                    src="/brand/mascots/mascot-msft.png"
                    alt="MSFT Merged Orb"
                    size={212}
                    tilt={4}
                    className="w-full h-auto drop-shadow-[0_28px_34px_rgba(0,71,255,0.24)]"
                  />
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 36, rotate: 10, scale: 0.85 }}
                animate={{ opacity: 1, y: 0, rotate: 5, scale: 1 }}
                transition={{ type: "spring", stiffness: 150, damping: 18, delay: 0.28 }}
                className="w-28 sm:w-44 -ml-4 sm:-ml-3"
              >
                <div className="animate-orb-float-delay">
                  <OrbInteractive
                    src="/brand/mascots/mascot-amzn.png"
                    alt="AMZN Merged Orb"
                    size={180}
                    tilt={9}
                    className="w-full h-auto drop-shadow-[0_22px_28px_rgba(0,71,255,0.16)]"
                  />
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* SECTION 2: Full-Bleed Base Cobalt Blue Live Stats Strip */}
        <section className="merged-blue-band py-9 px-4 sm:px-6">
          <ScrollReveal className="max-w-6xl mx-auto grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-0 lg:divide-x lg:divide-white/20">
            <div className="lg:px-6 space-y-1.5">
              <div className="flex items-center gap-2 text-white/75 text-xs">
                <Droplets className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Total Supplied Liquidity</span>
              </div>
              <p className="font-display text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-white">
                {isLoading || !liveStats ? "…" : formatUsdc(liveStats.supplied, 0)}
              </p>
            </div>
            <div className="lg:px-6 space-y-1.5">
              <div className="flex items-center gap-2 text-white/75 text-xs">
                <Wallet className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Available Free USDC</span>
              </div>
              <p className="font-display text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-white">
                {isLoading || !liveStats ? "…" : formatUsdc(liveStats.available, 0)}
              </p>
            </div>
            <div className="lg:px-6 space-y-1.5">
              <div className="flex items-center gap-2 text-white/75 text-xs">
                <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Live Markets (2 Isolated · 1 Portfolio)</span>
              </div>
              <p className="font-display text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-white">
                {liveStats ? liveStats.marketCount : 3}
              </p>
            </div>
            <div className="lg:px-6 space-y-1.5">
              <div className="flex items-center gap-2 text-white/75 text-xs">
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>No maturity date · Zero late fees</span>
              </div>
              <p className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                Open-Ended
              </p>
            </div>
          </ScrollReveal>
        </section>

        {/* SECTION 3: Split Feature Band with LIVE Interactive Borrow Simulator (Pure White) */}
        <section id="simulator" className="scroll-mt-32 bg-[var(--bg-surface)] py-20 sm:py-28 px-4 sm:px-6">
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
                  Drag the sliders to preview your live borrowing limits. Every health check is
                  calculated transparently and enforced automatically onchain.
                </p>
              </div>

              <ul className="divide-y divide-[var(--border-subtle)] text-xs">
                <li className="py-3 flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#0047FF] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-[var(--text-primary)]">Verified Stock Collateral</p>
                    <p className="text-[var(--text-secondary)] mt-0.5">
                      Every supported stock is verified by its onchain identity so counterfeit tokens are rejected automatically.
                    </p>
                  </div>
                </li>
                <li className="py-3 flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#0047FF] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-[var(--text-primary)]">Live Price Protection</p>
                    <p className="text-[var(--text-secondary)] mt-0.5">
                      Stale price feeds or network interruptions pause risky borrows while keeping repayment open.
                    </p>
                  </div>
                </li>
                <li className="py-3 flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#0047FF] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-[var(--text-primary)]">Clean Full Repayment</p>
                    <p className="text-[var(--text-secondary)] mt-0.5">
                      One-click full repayment clears exact accrued debt to zero with no leftover dust.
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

        {/* SECTION 4: Open Floating 3-Mode Showcase (Ice-Mist Band) */}
        <section id="how-it-works" className="scroll-mt-32 merged-mist-band py-24 sm:py-32 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto space-y-14">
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
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0047FF] pb-0.5 merged-underline-hover"
              >
                Compare market architecture <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </ScrollReveal>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {[
                {
                  src: "/brand/mascots/mascot-aapl.png",
                  tilt: -7,
                  floatClass: "animate-orb-float",
                  title: "Isolated Stock Pools",
                  desc: "One allowlisted B20 asset paired with its own USDC pool, independent LTV, borrow cap, and pause controls.",
                },
                {
                  src: "/brand/mascots/mascot-nvda.png",
                  tilt: 7,
                  floatClass: "animate-orb-float-slow",
                  title: "B20 Multiplier Native",
                  desc: "Reads corporate-action multipliers and share-equivalent balances without double-counting Chainlink total-return feeds.",
                },
                {
                  src: "/brand/mascots/mascot-msft.png",
                  tilt: -6,
                  floatClass: "animate-orb-float-delay",
                  title: "Unified Portfolio Credit",
                  desc: "Deposit multiple B20 stocks in one portfolio governed by per-asset LTVs, a 60% concentration cap, and full-portfolio checks.",
                },
              ].map((card, idx) => (
                <ScrollReveal key={card.title} delay={idx * 0.08}>
                  <div className="group rounded-3xl bg-[var(--bg-surface)]/80 backdrop-blur-sm p-8 h-full flex flex-col items-start gap-6 shadow-[0_14px_40px_-18px_rgba(0,71,255,0.12)] hover:shadow-[0_24px_56px_-18px_rgba(0,71,255,0.2)] hover:-translate-y-1.5 transition-all duration-300">
                    <div className="w-full flex justify-center py-3">
                      <div className={card.floatClass}>
                        <OrbInteractive
                          src={card.src}
                          alt={card.title}
                          size={124}
                          tilt={card.tilt}
                          className="w-28 h-28 drop-shadow-[0_16px_22px_rgba(0,71,255,0.16)]"
                        />
                      </div>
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

        {/* SECTION 5: Split Feature Band (Pure White) */}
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
                      <p className="text-xs font-bold">Open-Ended Credit</p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        No fixed maturity date or late fees
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-[#0047FF]">
                    0% Late Penalty
                  </span>
                </div>

                <blockquote className="font-display text-xl sm:text-2xl font-bold tracking-tight leading-snug">
                  &ldquo;Repay partially anytime to trim debt, or use{" "}
                  <span className="text-[#0047FF]">Full Repay</span> to settle exact accrued
                  interest to zero and unlock 100% of your shares.&rdquo;
                </blockquote>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
                  <span>Health Factor enforced atomically on every borrow and withdrawal</span>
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

        {/* SECTION 6: Full-Bleed Base Cobalt Blue Split Band */}
        <section id="pools" className="scroll-mt-32 merged-blue-band py-20 sm:py-28 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <ScrollReveal className="lg:col-span-5 space-y-5">
              <h2 className="font-display text-3xl sm:text-[42px] font-extrabold tracking-[-0.035em] leading-[1.08] text-white">
                One risk engine.
                <br />
                Three live pools.
              </h2>
              <p className="text-sm sm:text-[15px] text-white/80 leading-relaxed">
                Each market runs its own dedicated USDC pool and yield-bearing supply vault,
                keeping supplier returns backed strictly by real borrower interest.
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
        <section id="markets" className="scroll-mt-32 merged-mist-band py-20 sm:py-28 px-4 sm:px-6">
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
                            {m.descriptor.marketType} Market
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
                            className="w-full py-2.5 px-4 rounded-xl bg-[var(--brand-blue-tint)] hover:bg-[#0047FF] text-[#0047FF] hover:text-white text-xs font-bold transition-all active:scale-[0.98] cursor-pointer"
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
          </div>
        </section>

        {/* SECTION 8: Interactive Orbital Verification Band (Pure White) */}
        <section id="security" className="scroll-mt-32 bg-[var(--bg-surface)] py-20 sm:py-28 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <ScrollReveal className="lg:col-span-5 space-y-5">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#0047FF]">
                Security &amp; Safeguards
              </p>
              <h2 className="font-display text-3xl sm:text-[42px] font-extrabold tracking-[-0.035em] leading-[1.08]">
                Every safeguard.
                <br />
                Verified onchain.
              </h2>
              <p className="text-sm sm:text-[15px] text-[var(--text-secondary)] leading-relaxed">
                Hover or tap any orbiting Merged Orb to explore how collateral verification,
                interest accounting, and price protection work behind every position.
              </p>
              <div>
                <Link href="/app/markets">
                  <Button size="md">Explore Markets</Button>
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
                Real lending mechanics from top to bottom with zero fabricated yield or hidden queues.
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
                  <h3 className="font-display text-lg font-bold text-white">USDC Supply Vaults</h3>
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
                    Real-time per-second interest accrual before every balance change, with clear
                    APR and estimated APY reporting everywhere.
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
        <section id="stocks" className="scroll-mt-32 bg-[var(--bg-surface)] py-20 sm:py-24 px-4 sm:px-6">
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
              {FIVE_ORBS.map((orb, idx) => {
                const floatClass =
                  idx % 3 === 0
                    ? "animate-orb-float"
                    : idx % 3 === 1
                      ? "animate-orb-float-slow"
                      : "animate-orb-float-delay";
                return (
                  <ScrollReveal key={orb.ticker} delay={idx * 0.06}>
                    <div className="flex flex-col items-center text-center gap-3 p-4 rounded-2xl transition-transform duration-300 hover:-translate-y-1">
                      <div className={floatClass}>
                        <OrbInteractive
                          src={orb.src}
                          alt={`${orb.ticker} Merged Orb`}
                          size={116}
                          tilt={orb.tilt}
                          className="w-24 h-24 sm:w-28 sm:h-28 drop-shadow-[0_14px_18px_rgba(0,71,255,0.12)]"
                        />
                      </div>
                      <span className="font-mono text-sm font-bold">{orb.ticker}</span>
                      <span
                        className={
                          orb.live
                            ? "text-xs font-semibold text-[var(--status-healthy)]"
                            : "text-xs font-medium text-[var(--text-muted)]"
                        }
                      >
                        {orb.status}
                      </span>
                    </div>
                  </ScrollReveal>
                );
              })}
            </div>
          </div>
        </section>

        {/* SECTION 11: Compact Full-Bleed Base Cobalt Blue Final CTA Strip */}
        <section className="merged-blue-band py-16 px-4 sm:px-6">
          <ScrollReveal className="max-w-6xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="space-y-1.5">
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
              <Link href="/app/markets">
                <button
                  type="button"
                  className="px-4 py-2.5 text-white hover:text-white/90 text-sm font-semibold transition-colors cursor-pointer relative after:content-[''] after:absolute after:left-0 after:bottom-0 after:w-full after:h-[2px] after:bg-white after:origin-left after:scale-x-0 hover:after:scale-x-100 after:transition-transform after:duration-300"
                >
                  Explore Markets
                </button>
              </Link>
            </div>
          </ScrollReveal>
        </section>
      </main>

      {/* SECTION 12: DISTINCT ORIGINAL MERGED INSTITUTIONAL OBSIDIAN FOOTER */}
      <footer className="relative z-10 bg-[#090C14] text-slate-400 border-t-2 border-[#0047FF]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
            <div className="md:col-span-5 space-y-4">
              <BrandLogo forceVariant="dark" />
              <p className="text-xs leading-relaxed max-w-sm text-slate-400">
                Non-custodial, open-ended lending infrastructure for tokenized stocks on Base.
                Borrow USDC transparently without selling long-term equity exposure.
              </p>
              <p className="inline-flex items-center gap-2 text-xs text-slate-300">
                <ShieldCheck className="w-3.5 h-3.5 text-[#3B82F6]" />
                Live on Base Sepolia
              </p>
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
                    className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-[#3B82F6]" />
                    Verified Contracts
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </li>
                <li>
                  <a
                    href="https://github.com/OpeyemiMoses/merged"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
                  >
                    <GitHubIcon className="w-3.5 h-3.5" />
                    GitHub Repository
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[11px] text-slate-500">
            <p>
              Currently operating on Base Sepolia testnet. Unaudited software. Not available to US
              users.
            </p>
            <p className="font-mono shrink-0">Merged · Base Sepolia</p>
          </div>
        </div>
      </footer>
      </div>
    </div>
  );
}
