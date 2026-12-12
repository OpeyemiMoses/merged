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
import { FaqSection } from "@/components/landing/FaqSection";
import { BlueDottedParticles } from "@/components/motion/BlueDottedParticles";
import {
  InteractiveLandingSimulator,
  InteractiveOrbitalShowcase,
  OrbInteractive,
  ScrollReveal,
} from "@/components/motion/MotionPrimitives";
import {
  AnimatedMetricValue,
  RiseText,
  WriteInText,
} from "@/components/motion/TextAnimations";
import { useTheme } from "@/components/providers/AppProviders";
import { Button, GitHubIcon, Skeleton, SkeletonReveal } from "@/components/ui/Primitives";
import { BASE_SEPOLIA_CONFIG } from "@/config/contracts";
import { useMarkets } from "@/hooks/useMergedData";
import { formatRayPercent, formatUsdc } from "@/lib/formatting/format";
import { getMascotForTokenAddress } from "@/lib/utils";
import { formatUnits } from "viem";

const SIX_ORBS = [
  { ticker: "AAPL", status: "Live", live: true, tilt: -6, src: "/brand/mascots/mascot-aapl.png" },
  { ticker: "NVDA", status: "Live", live: true, tilt: 6, src: "/brand/mascots/mascot-nvda.png" },
  { ticker: "MSFT", status: "Live", live: true, tilt: -5, src: "/brand/mascots/mascot-msft.png" },
  { ticker: "AMZN", status: "Live", live: true, tilt: 6, src: "/brand/mascots/mascot-amzn.png" },
  { ticker: "TSLA", status: "Live", live: true, tilt: -6, src: "/brand/mascots/mascot-tsla.png" },
  { ticker: "GOOGL", status: "Live", live: true, tilt: 5, src: "/brand/mascots/mascot-googl.png" },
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
            <RiseText
              as="h1"
              mode="mount"
              delay={0.04}
              stagger={0.065}
              duration={0.62}
              lines={["Your stocks.", "Your liquidity."]}
              className="font-display text-5xl sm:text-6xl lg:text-[68px] font-extrabold tracking-[-0.04em] leading-[1.03] text-[#0047FF]"
            />

            <WriteInText
              as="p"
              mode="mount"
              granularity="word"
              delay={0.22}
              stepDelay={0.026}
              text="Unlock USDC against tokenized stocks on Base without ever selling your long-term shares."
              className="text-base sm:text-lg text-[var(--text-secondary)] max-w-xl mx-auto leading-relaxed"
            />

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

            {/* Dynamic Trio of 3 Full-Body Posing Stock Ninjas */}
            <div className="pt-8 sm:pt-12 flex items-end justify-center max-w-3xl mx-auto">
              <motion.div
                initial={{ opacity: 0, y: 36, x: -16, scale: 0.88 }}
                animate={{ opacity: 1, y: -18, x: 0, scale: 1 }}
                transition={{ type: "spring", stiffness: 150, damping: 18, delay: 0.22 }}
                className="w-32 sm:w-52 -mr-4 sm:-mr-6"
              >
                <div className="animate-orb-float-slow">
                  <OrbInteractive
                    src="/brand/mascots/hero-ninja-nvda.png"
                    alt="NVDA Stock Ninja"
                    size={220}
                    tilt={-6}
                    className="w-full h-auto drop-shadow-[0_24px_28px_rgba(0,71,255,0.16)]"
                  />
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 42, scale: 0.86 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ type: "spring", stiffness: 165, damping: 18, delay: 0.14 }}
                className="w-44 sm:w-64 z-10"
              >
                <div className="animate-orb-float">
                  <OrbInteractive
                    src="/brand/mascots/hero-ninja-msft.png"
                    alt="MSFT Stock Ninja"
                    size={260}
                    tilt={2}
                    className="w-full h-auto drop-shadow-[0_28px_34px_rgba(0,71,255,0.24)]"
                  />
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 36, x: 16, scale: 0.88 }}
                animate={{ opacity: 1, y: -6, x: 0, scale: 1 }}
                transition={{ type: "spring", stiffness: 150, damping: 18, delay: 0.28 }}
                className="w-28 sm:w-44 -ml-4 sm:-ml-5"
              >
                <div className="animate-orb-float-delay">
                  <OrbInteractive
                    src="/brand/mascots/hero-ninja-amzn.png"
                    alt="AMZN Stock Ninja"
                    size={200}
                    tilt={5}
                    className="w-full h-auto drop-shadow-[0_24px_28px_rgba(0,71,255,0.16)]"
                  />
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* SECTION 2: Full-Bleed Base Cobalt Blue Live Stats Strip */}
        <section className="merged-blue-band py-9 px-4 sm:px-6 overflow-hidden">
          <div className="max-w-6xl mx-auto grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-0 lg:divide-x lg:divide-white/20">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: "some" }}
              transition={{ duration: 0.5, delay: 0, ease: [0.16, 1, 0.3, 1] }}
              className="lg:px-6 space-y-1.5"
            >
              <div className="flex items-center gap-2 text-white/75 text-xs">
                <Droplets className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <WriteInText
                  as="span"
                  text="Total Supplied Liquidity"
                  granularity="char"
                  delay={0.04}
                  stepDelay={0.018}
                />
              </div>
              <SkeletonReveal
                isLoading={isLoading || !liveStats}
                skeleton={<Skeleton variant="onBlue" className="h-8 w-36 mt-1" />}
              >
                <p className="font-display text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-white">
                  <AnimatedMetricValue
                    value={
                      isLoading || !liveStats
                        ? null
                        : Number(formatUnits(liveStats.supplied, 6))
                    }
                    prefix="$"
                    decimals={0}
                    delay={0.08}
                    duration={1150}
                  />
                </p>
              </SkeletonReveal>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: "some" }}
              transition={{ duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="lg:px-6 space-y-1.5"
            >
              <div className="flex items-center gap-2 text-white/75 text-xs">
                <Wallet className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <WriteInText
                  as="span"
                  text="Available Free USDC"
                  granularity="char"
                  delay={0.12}
                  stepDelay={0.018}
                />
              </div>
              <SkeletonReveal
                isLoading={isLoading || !liveStats}
                skeleton={<Skeleton variant="onBlue" className="h-8 w-36 mt-1" />}
              >
                <p className="font-display text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-white">
                  <AnimatedMetricValue
                    value={
                      isLoading || !liveStats
                        ? null
                        : Number(formatUnits(liveStats.available, 6))
                    }
                    prefix="$"
                    decimals={0}
                    delay={0.16}
                    duration={1150}
                  />
                </p>
              </SkeletonReveal>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: "some" }}
              transition={{ duration: 0.5, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="lg:px-6 space-y-1.5"
            >
              <div className="flex items-center gap-2 text-white/75 text-xs">
                <Layers className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <WriteInText
                  as="span"
                  text="Live Markets (6 Isolated · 1 Portfolio)"
                  granularity="word"
                  delay={0.2}
                  stepDelay={0.032}
                />
              </div>
              <p className="font-display text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-white">
                <AnimatedMetricValue
                  value={liveStats ? liveStats.marketCount : 7}
                  decimals={0}
                  delay={0.24}
                  duration={800}
                />
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: "some" }}
              transition={{ duration: 0.5, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="lg:px-6 space-y-1.5"
            >
              <div className="flex items-center gap-2 text-white/75 text-xs">
                <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <WriteInText
                  as="span"
                  text="No maturity date · Zero late fees"
                  granularity="word"
                  delay={0.28}
                  stepDelay={0.032}
                />
              </div>
              <WriteInText
                as="p"
                text="Open-Ended"
                granularity="char"
                delay={0.34}
                stepDelay={0.038}
                showCursor
                cursorClassName="bg-white"
                className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white"
              />
            </motion.div>
          </div>
        </section>

        {/* SECTION 3: Split Feature Band with LIVE Interactive Borrow Simulator (Pure White) */}
        <section id="simulator" className="scroll-mt-32 bg-[var(--bg-surface)] py-20 sm:py-28 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <ScrollReveal className="lg:col-span-5 space-y-6">
              <div className="space-y-3">
                <WriteInText
                  as="p"
                  text="Interactive Risk Preview"
                  granularity="char"
                  stepDelay={0.02}
                  showCursor
                  className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#0047FF]"
                />
                <RiseText
                  as="h2"
                  delay={0.08}
                  stagger={0.06}
                  lines={["Know what", "you're", "borrowing."]}
                  className="font-display text-3xl sm:text-[42px] font-extrabold tracking-[-0.035em] leading-[1.08]"
                />
                <WriteInText
                  as="p"
                  delay={0.18}
                  granularity="word"
                  stepDelay={0.02}
                  text="Drag the sliders to preview your live borrowing limits. Every health check is calculated transparently and enforced automatically onchain."
                  className="text-sm sm:text-[15px] text-[var(--text-secondary)] leading-relaxed"
                />
              </div>

              <ul className="divide-y divide-[var(--border-subtle)] text-xs">
                <li className="py-3 flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#0047FF] shrink-0 mt-0.5" />
                  <div>
                    <RiseText
                      as="p"
                      text="Verified Stock Collateral"
                      delay={0.12}
                      stagger={0.03}
                      className="font-semibold text-[var(--text-primary)]"
                    />
                    <WriteInText
                      as="p"
                      delay={0.18}
                      granularity="word"
                      stepDelay={0.016}
                      text="Every supported stock is verified by its onchain identity so counterfeit tokens are rejected automatically."
                      className="text-[var(--text-secondary)] mt-0.5"
                    />
                  </div>
                </li>
                <li className="py-3 flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#0047FF] shrink-0 mt-0.5" />
                  <div>
                    <RiseText
                      as="p"
                      text="Live Price Protection"
                      delay={0.2}
                      stagger={0.03}
                      className="font-semibold text-[var(--text-primary)]"
                    />
                    <WriteInText
                      as="p"
                      delay={0.26}
                      granularity="word"
                      stepDelay={0.016}
                      text="Stale price feeds or network interruptions pause risky borrows while keeping repayment open."
                      className="text-[var(--text-secondary)] mt-0.5"
                    />
                  </div>
                </li>
                <li className="py-3 flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#0047FF] shrink-0 mt-0.5" />
                  <div>
                    <RiseText
                      as="p"
                      text="Clean Full Repayment"
                      delay={0.28}
                      stagger={0.03}
                      className="font-semibold text-[var(--text-primary)]"
                    />
                    <WriteInText
                      as="p"
                      delay={0.34}
                      granularity="word"
                      stepDelay={0.016}
                      text="One-click full repayment clears exact accrued debt to zero with no leftover dust."
                      className="text-[var(--text-secondary)] mt-0.5"
                    />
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
              <RiseText
                as="h2"
                lines={["Start with one stock.", "Or merge your portfolio."]}
                stagger={0.055}
                className="font-display text-3xl sm:text-[42px] font-extrabold tracking-[-0.035em] leading-[1.08]"
              />
              <WriteInText
                as="p"
                delay={0.14}
                granularity="word"
                stepDelay={0.02}
                text="Keep risk cleanly isolated inside single-stock pools or combine multiple B20 stocks into one unified account with 60% concentration caps."
                className="text-sm sm:text-[15px] text-[var(--text-secondary)] leading-relaxed"
              />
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
                      <RiseText
                        as="h3"
                        text={card.title}
                        delay={idx * 0.08 + 0.08}
                        stagger={0.035}
                        className="font-display text-lg font-bold"
                      />
                      <WriteInText
                        as="p"
                        text={card.desc}
                        delay={idx * 0.08 + 0.16}
                        granularity="word"
                        stepDelay={0.016}
                        className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed"
                      />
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
              <WriteInText
                as="p"
                text="Open-Ended Credit"
                granularity="char"
                stepDelay={0.022}
                showCursor
                className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#0047FF]"
              />
              <RiseText
                as="h2"
                delay={0.08}
                stagger={0.06}
                lines={["Hold your upside.", "Unlock real USDC."]}
                className="font-display text-3xl sm:text-[42px] font-extrabold tracking-[-0.035em] leading-[1.08]"
              />
              <WriteInText
                as="p"
                delay={0.18}
                granularity="word"
                stepDelay={0.02}
                text="Don't interrupt a long-term stock position just to access working liquidity. Keep your exposure intact and settle whenever it fits your timeline."
                className="text-sm sm:text-[15px] text-[var(--text-secondary)] leading-relaxed"
              />
              <div className="flex flex-wrap items-center gap-3">
                <Link href="/app/borrow">
                  <Button size="md">Calculate Borrow Power</Button>
                </Link>
                <Link href="/app/agent">
                  <Button size="md" variant="secondary">
                    Open Repay Agent
                  </Button>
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

                <WriteInText
                  as="blockquote"
                  delay={0.12}
                  granularity="word"
                  stepDelay={0.024}
                  showCursor
                  text="“Repay anytime by command through the Merged Repay Agent, arm 24/7 automatic Health Factor protection, or settle 100% of accrued debt to zero.”"
                  className="font-display text-xl sm:text-2xl font-bold tracking-tight leading-snug"
                />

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
              <RiseText
                as="h2"
                lines={["One risk engine.", "Seven live pools."]}
                stagger={0.06}
                className="font-display text-3xl sm:text-[42px] font-extrabold tracking-[-0.035em] leading-[1.08] text-white"
              />
              <WriteInText
                as="p"
                delay={0.14}
                granularity="word"
                stepDelay={0.02}
                text="Each market runs its own dedicated USDC pool and yield-bearing supply vault, keeping supplier returns backed strictly by real borrower interest."
                className="text-sm sm:text-[15px] text-white/80 leading-relaxed"
              />
              <div>
                <Link href="/app/supply">
                  <Button size="md" variant="white">
                    Supply USDC Liquidity
                  </Button>
                </Link>
              </div>
            </ScrollReveal>

            <div className="lg:col-span-7 space-y-3.5">
              <SkeletonReveal
                isLoading={isLoading || !markets || markets.length === 0}
                className="space-y-3.5"
                skeleton={
                  <>
                    {[0, 1, 2].map((i) => (
                      <div
                        key={i}
                        className="rounded-2xl bg-white/12 border border-white/15 px-5 py-4 flex items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-3.5">
                          <Skeleton variant="onBlue" className="w-11 h-11 rounded-full shrink-0" />
                          <div className="space-y-2">
                            <Skeleton variant="onBlue" className="h-4 w-40" />
                            <Skeleton variant="onBlue" className="h-3 w-28" />
                          </div>
                        </div>
                        <div className="space-y-2 flex flex-col items-end">
                          <Skeleton variant="onBlue" className="h-4 w-20" />
                          <Skeleton variant="onBlue" className="h-3 w-32" />
                        </div>
                      </div>
                    ))}
                  </>
                }
              >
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
                            <AnimatedMetricValue
                              value={Number(formatUnits(m.availableLiquidity, 6))}
                              prefix="$"
                              decimals={0}
                              delay={i * 0.08 + 0.1}
                              duration={950}
                            />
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
              </SkeletonReveal>
            </div>
          </div>
        </section>

        {/* SECTION 7: 3-Card Split-Top Live Market Showcase (Ice-Mist Band) */}
        <section id="markets" className="scroll-mt-32 merged-mist-band py-20 sm:py-28 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto space-y-9">
            <ScrollReveal className="flex flex-wrap items-end justify-between gap-4">
              <div className="space-y-2">
                <WriteInText
                  as="p"
                  text="Live Base Markets"
                  granularity="char"
                  stepDelay={0.02}
                  showCursor
                  className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#0047FF]"
                />
                <RiseText
                  as="h2"
                  delay={0.08}
                  stagger={0.05}
                  text="Markets built for real collateral."
                  className="font-display text-3xl sm:text-[42px] font-extrabold tracking-[-0.035em]"
                />
              </div>
              <Link
                href="/app/markets"
                className="text-xs font-bold text-[#0047FF] hover:underline inline-flex items-center gap-1"
              >
                See all markets <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </ScrollReveal>

            <SkeletonReveal
              isLoading={isLoading || !markets || markets.length === 0}
              className="grid grid-cols-1 md:grid-cols-3 gap-6"
              skeleton={
                <>
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      className="merged-card rounded-[28px] overflow-hidden flex flex-col"
                    >
                      <div className="merged-card-top-wash h-44 flex items-center justify-center relative px-6">
                        <Skeleton className="w-24 h-24 rounded-full" />
                        <Skeleton className="absolute top-4 right-4 h-6 w-16 rounded-full" />
                      </div>
                      <div className="p-6 space-y-4">
                        <div className="space-y-2">
                          <Skeleton className="h-3 w-24" />
                          <Skeleton className="h-5 w-44" />
                          <Skeleton className="h-3.5 w-52" />
                        </div>
                        <Skeleton className="h-10 w-full rounded-xl" />
                      </div>
                    </div>
                  ))}
                </>
              }
            >
              {(markets ?? []).map((m, idx) => {
                const badgeText =
                  m.descriptor.key.includes("aapl") ||
                  m.descriptor.key.includes("msft") ||
                  m.descriptor.key.includes("googl")
                    ? "55% LTV"
                    : m.descriptor.key.includes("nvda") || m.descriptor.key.includes("amzn")
                      ? "50% LTV"
                      : m.descriptor.key.includes("tsla")
                        ? "45% LTV"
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
                          <RiseText
                            as="h3"
                            text={m.descriptor.name}
                            delay={idx * 0.08 + 0.06}
                            stagger={0.035}
                            className="font-display text-lg font-bold"
                          />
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
            </SkeletonReveal>
          </div>
        </section>

        {/* SECTION 8: Interactive Orbital Verification Band (Pure White) */}
        <section id="security" className="scroll-mt-32 bg-[var(--bg-surface)] py-20 sm:py-28 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <ScrollReveal className="lg:col-span-5 space-y-5">
              <WriteInText
                as="p"
                text="Security & Safeguards"
                granularity="char"
                stepDelay={0.02}
                showCursor
                className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#0047FF]"
              />
              <RiseText
                as="h2"
                delay={0.08}
                stagger={0.06}
                lines={["Every safeguard.", "Verified onchain."]}
                className="font-display text-3xl sm:text-[42px] font-extrabold tracking-[-0.035em] leading-[1.08]"
              />
              <WriteInText
                as="p"
                delay={0.18}
                granularity="word"
                stepDelay={0.02}
                text="Hover or tap any orbiting Merged Orb to explore how collateral verification, interest accounting, and price protection work behind every position."
                className="text-sm sm:text-[15px] text-[var(--text-secondary)] leading-relaxed"
              />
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
              <WriteInText
                as="p"
                text="Protocol Mechanics"
                granularity="char"
                stepDelay={0.022}
                showCursor
                cursorClassName="bg-white"
                className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/75"
              />
              <RiseText
                as="h2"
                delay={0.08}
                stagger={0.06}
                lines={["Stocks. Credit.", "And onchain clarity."]}
                className="font-display text-3xl sm:text-[42px] font-extrabold tracking-[-0.035em] leading-[1.08] text-white"
              />
              <WriteInText
                as="p"
                delay={0.18}
                granularity="word"
                stepDelay={0.022}
                text="Real lending mechanics from top to bottom with zero fabricated yield or hidden queues."
                className="text-sm sm:text-[15px] text-white/80"
              />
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
                  <RiseText
                    as="h3"
                    text="USDC Supply Vaults"
                    delay={0.08}
                    stagger={0.04}
                    className="font-display text-lg font-bold text-white"
                  />
                  <WriteInText
                    as="p"
                    delay={0.14}
                    granularity="word"
                    stepDelay={0.018}
                    text="Suppliers receive composable vault shares accruing 90% of realized borrower interest, bounded strictly by free liquidity."
                    className="text-xs sm:text-sm text-white/80 leading-relaxed"
                  />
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
                  <RiseText
                    as="h3"
                    text="Kinked Utilization Rates"
                    delay={0.14}
                    stagger={0.04}
                    className="font-display text-lg font-bold text-white"
                  />
                  <WriteInText
                    as="p"
                    delay={0.2}
                    granularity="word"
                    stepDelay={0.018}
                    text="Real-time per-second interest accrual before every balance change, with clear APR and estimated APY reporting everywhere."
                    className="text-xs sm:text-sm text-white/80 leading-relaxed"
                  />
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
                  <RiseText
                    as="h3"
                    text="Fail-Safe Oracle Policy"
                    delay={0.2}
                    stagger={0.04}
                    className="font-display text-lg font-bold text-white"
                  />
                  <WriteInText
                    as="p"
                    delay={0.26}
                    granularity="word"
                    stepDelay={0.018}
                    text="Stale feeds, corporate-action halts, or sequencer downtime fail closed on new borrows while keeping repayments open."
                    className="text-xs sm:text-sm text-white/80 leading-relaxed"
                  />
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
                <WriteInText
                  as="p"
                  text="The Merged Orbs"
                  granularity="char"
                  stepDelay={0.022}
                  showCursor
                  className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#0047FF]"
                />
                <RiseText
                  as="h2"
                  delay={0.08}
                  stagger={0.05}
                  text="Six stock themes. One unified protocol."
                  className="font-display text-2xl sm:text-4xl font-extrabold tracking-[-0.035em]"
                />
              </div>
              <Link href="/app/markets">
                <Button size="sm">Explore Markets</Button>
              </Link>
            </ScrollReveal>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-5">
              {SIX_ORBS.map((orb, idx) => {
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
                      <WriteInText
                        as="span"
                        text={orb.ticker}
                        granularity="char"
                        delay={idx * 0.06 + 0.08}
                        stepDelay={0.03}
                        className="font-mono text-sm font-bold"
                      />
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

        {/* SECTION 10.5: Frequently Asked Questions */}
        <FaqSection />

        {/* SECTION 11: Compact Full-Bleed Base Cobalt Blue Final CTA Strip */}
        <section className="merged-blue-band py-16 px-4 sm:px-6">
          <ScrollReveal className="max-w-6xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="space-y-1.5">
              <RiseText
                as="h2"
                lines={["Your stock-backed liquidity", "starts here."]}
                stagger={0.06}
                className="font-display text-2xl sm:text-4xl font-extrabold tracking-[-0.035em] text-white"
              />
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
      <footer className="relative z-10 bg-[#090C14] text-slate-400 border-t-2 border-[#0047FF] pb-20 md:pb-0">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
            <div className="md:col-span-5 space-y-4">
              <BrandLogo forceVariant="dark" />
              <WriteInText
                as="p"
                granularity="word"
                stepDelay={0.018}
                text="Non-custodial, open-ended lending infrastructure for tokenized stocks on Base. Borrow USDC transparently without selling long-term equity exposure."
                className="text-xs leading-relaxed max-w-sm text-slate-400"
              />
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
                <li>
                  <Link href="/app/agent" className="hover:text-white transition-colors">
                    Repay Agent
                  </Link>
                </li>
              </ul>
            </div>

            <div className="md:col-span-2 space-y-3 text-xs">
              <p className="font-semibold text-white uppercase tracking-wider text-[11px]">
                Resources
              </p>
              <ul className="space-y-2">
                <li>
                  <Link href="/docs" className="hover:text-white transition-colors">
                    Documentation
                  </Link>
                </li>
                <li>
                  <Link href="/how-to-use" className="hover:text-white transition-colors">
                    How to Use
                  </Link>
                </li>
                <li>
                  <a href="#faq" className="hover:text-white transition-colors">
                    FAQ
                  </a>
                </li>
                <li>
                  <Link href="/app/portfolio" className="hover:text-white transition-colors">
                    Portfolio
                  </Link>
                </li>
                <li>
                  <Link href="/app/activity" className="hover:text-white transition-colors">
                    Activity
                  </Link>
                </li>
              </ul>
            </div>

            <div className="md:col-span-3 space-y-3 text-xs">
              <p className="font-semibold text-white uppercase tracking-wider text-[11px]">
                Legal &amp; Verification
              </p>
              <ul className="space-y-2">
                <li>
                  <Link href="/privacy" className="hover:text-white transition-colors">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link href="/disclaimer" className="hover:text-white transition-colors">
                    Disclaimer
                  </Link>
                </li>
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

      {/* Fixed Bottom Section Navigation on Mobile */}
      <nav
        aria-label="Mobile landing page sections"
        className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-[var(--bg-surface)]/92 backdrop-blur-xl border-t border-[var(--border-subtle)] shadow-[0_-8px_30px_rgba(11,15,25,0.08)]"
      >
        <div className="grid grid-cols-6 px-1 pt-1.5 pb-[calc(0.5rem+env(safe-area-inset-bottom))]">
          {[
            { href: "#simulator", label: "Simulator", icon: Gauge },
            { href: "#how-it-works", label: "Steps", icon: Layers },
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
                className="flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl text-[var(--text-secondary)] hover:text-[#0047FF] active:text-[#0047FF] transition-colors"
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="text-[10px] font-medium leading-none tracking-tight truncate max-w-full">
                  {item.label}
                </span>
              </a>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
