"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Moon,
  ShieldCheck,
  Sun,
} from "lucide-react";
import { formatUnits } from "viem";
import { BrandLogo } from "@/components/layout/BrandLogo";
import { useTheme } from "@/components/providers/AppProviders";
import { Button, OracleStatusBadge, Skeleton } from "@/components/ui/Primitives";
import { BASE_SEPOLIA_CONFIG } from "@/config/contracts";
import { useMarkets } from "@/hooks/useMergedData";
import { formatRayPercent, formatUsdc } from "@/lib/formatting/format";
import { getMascotForTokenAddress } from "@/lib/utils";

const FIVE_ORBS = [
  {
    ticker: "AAPL",
    status: "Live · mAAPL",
    live: true,
    src: "/brand/mascots/mascot-aapl.png",
  },
  {
    ticker: "NVDA",
    status: "Live · mNVDA",
    live: true,
    src: "/brand/mascots/mascot-nvda.png",
  },
  {
    ticker: "MSFT",
    status: "Allowlist Theme",
    live: false,
    src: "/brand/mascots/mascot-msft.png",
  },
  {
    ticker: "AMZN",
    status: "Allowlist Theme",
    live: false,
    src: "/brand/mascots/mascot-amzn.png",
  },
  {
    ticker: "TSLA",
    status: "Allowlist Theme",
    live: false,
    src: "/brand/mascots/mascot-tsla.png",
  },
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

  const aaplMarket = markets?.find((m) => m.descriptor.key === "isolated-maapl-usdc");
  const aaplOracle = aaplMarket?.oracles[BASE_SEPOLIA_CONFIG.mockMarkets.mAAPL];

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Sticky Editorial Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/88 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" aria-label="Merged Home" className="shrink-0">
            <BrandLogo />
          </Link>

          <nav
            aria-label="Primary landing navigation"
            className="hidden md:flex items-center gap-6 text-[13px] font-medium text-[var(--text-secondary)]"
          >
            <Link href="/app/overview" className="hover:text-[var(--text-primary)] transition-colors">
              Overview
            </Link>
            <Link href="/app/markets" className="hover:text-[var(--text-primary)] transition-colors">
              Markets
            </Link>
            <Link href="/app/borrow" className="hover:text-[var(--text-primary)] transition-colors">
              Borrow
            </Link>
            <Link href="/app/supply" className="hover:text-[var(--text-primary)] transition-colors">
              Supply
            </Link>
            <Link href="/app/transparency" className="hover:text-[var(--text-primary)] transition-colors">
              Transparency
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
              className="p-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {theme === "light" ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full bg-[var(--brand-blue-tint)] text-[#0047FF]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#0047FF]" aria-hidden="true" />
              Base Sepolia
            </span>
            <Link href="/app/overview">
              <Button size="sm">Launch App</Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* SECTION 1: Centered Hero Band (Ice-Mist Wash + Centered 3D Merged Orbs Trio) */}
        <section className="merged-hero-wash pt-14 sm:pt-20 pb-14 sm:pb-16 px-4 sm:px-6">
          <div className="max-w-4xl mx-auto text-center space-y-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#0047FF]">
              Base Stocks Maxxing · Programmable Stock Markets
            </p>

            <h1 className="text-4xl sm:text-6xl font-bold tracking-[-0.04em] leading-[1.03] text-[#0047FF]">
              Your stocks.
              <br />
              Your liquidity.
            </h1>

            <p className="text-sm sm:text-base text-[var(--text-secondary)] max-w-xl mx-auto leading-relaxed">
              Borrow USDC against allowlisted B20 tokenized stocks on Base without selling them.
              Open-ended lending, transparent onchain risk controls, and ERC-4626 supply vaults.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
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
            </div>

            <p className="text-[11px] text-[var(--text-muted)]">
              Live on Base Sepolia (84532) · Unaudited hackathon prototype · Mock B20 test assets · Not available to US users
            </p>

            {/* Centered Floating Trio of Transparent 3D Merged Orbs */}
            <div className="pt-4 sm:pt-6 flex items-end justify-center gap-2 sm:gap-5 max-w-2xl mx-auto">
              <div className="w-28 sm:w-40 animate-orb-float-slow">
                <img
                  src="/brand/mascots/mascot-nvda.png"
                  alt="NVDA Merged Orb mascot with emerald-green lightning veins"
                  width={176}
                  height={176}
                  className="w-full h-auto object-contain drop-shadow-[0_18px_22px_rgba(0,71,255,0.16)]"
                />
              </div>
              <div className="w-32 sm:w-44 -mx-3 sm:-mx-2 -translate-y-3 animate-orb-float z-10">
                <img
                  src="/brand/mascots/mascot-msft.png"
                  alt="MSFT Merged Orb mascot with Base Blue lightning veins"
                  width={196}
                  height={196}
                  className="w-full h-auto object-contain drop-shadow-[0_22px_28px_rgba(0,71,255,0.22)]"
                />
              </div>
              <div className="w-28 sm:w-40 animate-orb-float-delay">
                <img
                  src="/brand/mascots/mascot-amzn.png"
                  alt="AMZN Merged Orb mascot with solar amber lightning veins"
                  width={176}
                  height={176}
                  className="w-full h-auto object-contain drop-shadow-[0_18px_22px_rgba(0,71,255,0.16)]"
                />
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: Full-Bleed Base Cobalt Blue Live Stats Strip */}
        <section className="merged-blue-band py-8 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-0 lg:divide-x lg:divide-white/20">
            <div className="lg:px-6 space-y-1">
              <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-white">
                {isLoading || !liveStats ? "…" : formatUsdc(liveStats.supplied, 0)}
              </p>
              <p className="text-xs text-white/80">Total Supplied (Base Sepolia)</p>
            </div>
            <div className="lg:px-6 space-y-1">
              <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-white">
                {isLoading || !liveStats ? "…" : formatUsdc(liveStats.available, 0)}
              </p>
              <p className="text-xs text-white/80">Available Free USDC</p>
            </div>
            <div className="lg:px-6 space-y-1">
              <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-white">
                {liveStats ? liveStats.marketCount : 3}
              </p>
              <p className="text-xs text-white/80">Live Markets (2 Isolated · 1 Portfolio)</p>
            </div>
            <div className="lg:px-6 space-y-1">
              <p className="text-2xl sm:text-3xl font-bold tracking-tight text-white">Open-Ended</p>
              <p className="text-xs text-white/80">No fixed maturity or late fees</p>
            </div>
          </div>
        </section>

        {/* SECTION 3: Split Feature Band — "Know what you're borrowing." (Pure White) */}
        <section className="bg-[var(--bg-surface)] py-20 sm:py-24 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-5 space-y-6">
              <div className="space-y-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#0047FF]">
                  Onchain Risk Clarity
                </p>
                <h2 className="text-3xl sm:text-4xl font-bold tracking-[-0.03em] leading-[1.1]">
                  Know what
                  <br />
                  you&apos;re
                  <br />
                  borrowing.
                </h2>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  Every collateral asset is verified by contract address in{" "}
                  <code className="font-mono text-xs">MarketRegistry</code>. Preview exact borrowing
                  power, Health Factor, LTV, and oracle freshness before signing a single transaction.
                </p>
              </div>

              <ul className="divide-y divide-[var(--border-subtle)] text-xs">
                <li className="py-3 flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#0047FF] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-[var(--text-primary)]">Strict B20 Allowlist</p>
                    <p className="text-[var(--text-secondary)] mt-0.5">
                      Counterfeit tokens sharing a familiar ticker are rejected at the contract boundary.
                    </p>
                  </div>
                </li>
                <li className="py-3 flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#0047FF] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-[var(--text-primary)]">Chainlink + Sequencer Guard</p>
                    <p className="text-[var(--text-secondary)] mt-0.5">
                      Stale prices or L2 sequencer downtime block new borrows while keeping repayments open.
                    </p>
                  </div>
                </li>
                <li className="py-3 flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#0047FF] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-[var(--text-primary)]">Dust-Free Settlement</p>
                    <p className="text-[var(--text-secondary)] mt-0.5">
                      <code className="font-mono">repayMax()</code> settles exact accrued interest to zero and unlocks remaining collateral.
                    </p>
                  </div>
                </li>
              </ul>

              <div>
                <Link href="/app/borrow">
                  <Button size="md">Open Borrow Workspace</Button>
                </Link>
              </div>
            </div>

            {/* Right: Floating Elevated Live Position Preview Card */}
            <div className="lg:col-span-7">
              <div className="merged-card-elevated rounded-3xl p-6 sm:p-7 relative overflow-hidden space-y-5">
                <div
                  className="pointer-events-none absolute -top-12 -right-12 w-44 h-44 rounded-full bg-[#0047FF]/10"
                  aria-hidden="true"
                />
                <div className="flex items-center justify-between gap-3 relative">
                  <div className="flex items-center gap-3">
                    <img
                      src="/brand/mascots/mascot-aapl.png"
                      alt="mAAPL Orb"
                      width={44}
                      height={44}
                      className="w-11 h-11 object-contain"
                    />
                    <div>
                      <p className="text-sm font-bold">mAAPL / USDC Isolated</p>
                      <p className="text-xs text-[var(--text-muted)]">
                        Test asset — not a real stock · Base Sepolia
                      </p>
                    </div>
                  </div>
                  {aaplOracle ? (
                    <OracleStatusBadge status={aaplOracle.status} />
                  ) : (
                    <Skeleton className="h-6 w-28" />
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 space-y-1.5">
                    <p className="text-[11px] font-medium text-[var(--text-muted)] uppercase tracking-wider">
                      Collateral Valuation
                    </p>
                    <p className="text-2xl font-bold font-mono tabular-nums">
                      {aaplOracle
                        ? `$${Number(formatUnits(aaplOracle.price, aaplOracle.decimals)).toFixed(2)}`
                        : "$200.00"}
                    </p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      55% Max LTV · 70% Liquidation Threshold
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[#0047FF]/25 bg-[var(--brand-blue-tint)] p-4 space-y-1.5">
                    <p className="text-[11px] font-medium text-[#0047FF] uppercase tracking-wider">
                      Pool Liquidity &amp; Rate
                    </p>
                    <p className="text-2xl font-bold font-mono tabular-nums text-[#0047FF]">
                      {aaplMarket ? formatUsdc(aaplMarket.availableLiquidity, 0) : "…"}
                    </p>
                    <p className="text-xs text-[var(--text-secondary)] font-mono">
                      Borrow {aaplMarket ? formatRayPercent(aaplMarket.borrowAprRay) : "2.00%"} APR
                    </p>
                  </div>
                </div>

                <div className="rounded-xl bg-[var(--bg-elevated)] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-[var(--text-secondary)]">
                    B20 Multiplier: <strong className="font-mono text-[var(--text-primary)]">1.0000x</strong> ·
                    No double-count feed
                  </span>
                  <Link href="/app/markets/isolated-maapl-usdc" className="text-[#0047FF] font-semibold hover:underline">
                    View Rate Curve →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 4: 3-Card Mode Showcase (Ice-Mist Band) */}
        <section className="merged-mist-band py-20 sm:py-24 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto space-y-10">
            <div className="max-w-2xl space-y-3">
              <h2 className="text-3xl sm:text-4xl font-bold tracking-[-0.03em] leading-[1.1]">
                Start with one stock.
                <br />
                Or merge your portfolio.
              </h2>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                Keep risk isolated inside single-asset markets or combine multiple allowlisted B20
                equities inside a unified portfolio account with onchain concentration limits.
              </p>
              <Link
                href="/app/markets"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0047FF] hover:underline"
              >
                Compare market architecture <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  src: "/brand/mascots/mascot-aapl.png",
                  title: "Isolated Stock Pools",
                  desc: "One allowlisted B20 collateral token paired with its own dedicated USDC pool, independent caps, LTV, and emergency pause controls.",
                },
                {
                  src: "/brand/mascots/mascot-nvda.png",
                  title: "B20 Multiplier Native",
                  desc: "Reads corporate-action multipliers and share-equivalent balances without double-counting Chainlink total-return equity feeds.",
                },
                {
                  src: "/brand/mascots/mascot-msft.png",
                  title: "Unified Portfolio Credit",
                  desc: "Deposit multiple B20 stocks into one account governed by per-asset LTVs, a 60% concentration cap, and full-portfolio health checks.",
                },
              ].map((card) => (
                <div
                  key={card.title}
                  className="merged-card rounded-3xl p-7 flex flex-col items-start gap-5 hover:-translate-y-0.5 transition-transform"
                >
                  <div className="w-full flex justify-center py-3">
                    <img
                      src={card.src}
                      alt={card.title}
                      width={112}
                      height={112}
                      className="w-28 h-28 object-contain"
                    />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-base font-bold">{card.title}</h3>
                    <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                      {card.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 5: Split Feature Band — "Hold your upside. Unlock real USDC." (Pure White) */}
        <section className="bg-[var(--bg-surface)] py-20 sm:py-24 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-5 space-y-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#0047FF]">
                Open-Ended Credit
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-[-0.03em] leading-[1.1]">
                Hold your upside.
                <br />
                Unlock real USDC.
              </h2>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                Selling long-term stock exposure interrupts your portfolio and can trigger unwanted
                timing or tax events. Merged keeps your equity exposure intact while unlocking
                transparent onchain credit.
              </p>
              <div>
                <Link href="/app/borrow">
                  <Button size="md">Calculate Borrow Power</Button>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="merged-card-elevated rounded-3xl p-7 sm:p-9 space-y-6">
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
                  <span className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-[var(--brand-blue-tint)] text-[#0047FF]">
                    0% Late Penalty
                  </span>
                </div>

                <blockquote className="text-lg sm:text-xl font-semibold tracking-tight leading-snug">
                  &ldquo;Repay partially anytime to reduce debt, or call{" "}
                  <span className="text-[#0047FF] font-mono">repayMax()</span> to settle exact
                  accrued interest to zero and immediately unlock 100% of your B20 stock
                  collateral.&rdquo;
                </blockquote>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
                  <span>Health Factor enforced atomically on every borrow &amp; withdrawal</span>
                  <a
                    href={`https://sepolia.basescan.org/address/${BASE_SEPOLIA_CONFIG.contracts.positionManager}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[#0047FF] font-medium hover:underline"
                  >
                    Verify on BaseScan <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 6: Full-Bleed Base Cobalt Blue Split Band — "One risk engine. Three live pools." */}
        <section className="merged-blue-band py-20 sm:py-24 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5 space-y-5">
              <h2 className="text-3xl sm:text-4xl font-bold tracking-[-0.03em] leading-[1.1] text-white">
                One risk engine.
                <br />
                Three live pools.
              </h2>
              <p className="text-sm text-white/80 leading-relaxed">
                Every isolated market and unified portfolio pool runs its own dedicated USDC
                <code className="font-mono text-white"> LendingPool</code> and ERC-4626{" "}
                <code className="font-mono text-white">SupplyVault</code> — keeping supplier yield
                100% backed by realized borrower interest.
              </p>
              <div>
                <Link href="/app/supply">
                  <Button size="md" variant="white">
                    Supply USDC Liquidity
                  </Button>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-3.5">
              {(markets ?? []).map((m) => (
                <Link
                  key={m.descriptor.id}
                  href={`/app/markets/${m.descriptor.key}`}
                  className="block rounded-2xl bg-white text-[#0A1024] px-5 py-4 shadow-[0_14px_34px_-12px_rgba(0,0,0,0.28)] hover:scale-[1.01] transition-transform"
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <img
                        src={getMascotForTokenAddress(m.descriptor.isolatedCollateralAddress)}
                        alt={m.descriptor.name}
                        width={42}
                        height={42}
                        className="w-10 h-10 object-contain shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-bold truncate">{m.descriptor.name}</p>
                        <p className="text-xs text-slate-500">
                          {m.descriptor.marketType} · Free Liquidity
                        </p>
                      </div>
                    </div>
                    <div className="text-right font-mono tabular-nums shrink-0">
                      <p className="text-base font-bold text-[#0047FF]">
                        {formatUsdc(m.availableLiquidity, 0)}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {formatRayPercent(m.borrowAprRay)} Borrow · {formatRayPercent(m.supplyAprRay)}{" "}
                        Supply
                      </p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 7: 3-Card Split-Top Live Market Showcase (Ice-Mist Band) */}
        <section className="merged-mist-band py-20 sm:py-24 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto space-y-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#0047FF]">
                  Live Base Sepolia Markets
                </p>
                <h2 className="text-3xl sm:text-4xl font-bold tracking-[-0.03em]">
                  Markets built for real collateral.
                </h2>
              </div>
              <Link
                href="/app/markets"
                className="text-xs font-semibold text-[#0047FF] hover:underline inline-flex items-center gap-1"
              >
                See all markets <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {(markets ?? []).map((m) => {
                const badgeText = m.descriptor.key.includes("aapl")
                  ? "55% LTV"
                  : m.descriptor.key.includes("nvda")
                    ? "50% LTV"
                    : "60% Cap";
                return (
                  <div
                    key={m.descriptor.id}
                    className="merged-card rounded-3xl overflow-hidden flex flex-col"
                  >
                    {/* Split-Top Ice Wash Banner with Floating 3D Orb */}
                    <div className="merged-card-top-wash h-40 flex items-center justify-center relative px-6">
                      <img
                        src={getMascotForTokenAddress(m.descriptor.isolatedCollateralAddress)}
                        alt={m.descriptor.name}
                        width={108}
                        height={108}
                        className="w-28 h-28 object-contain"
                      />
                      <span className="absolute top-4 right-4 text-[11px] font-mono font-bold px-2.5 py-1 rounded-full bg-[var(--bg-surface)] text-[#0047FF] border border-[var(--border-subtle)] shadow-sm">
                        {badgeText}
                      </span>
                    </div>

                    {/* Crisp White Bottom Body */}
                    <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                      <div className="space-y-2">
                        <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                          {m.descriptor.marketType} · Test Asset
                        </p>
                        <h3 className="text-base font-bold">{m.descriptor.name}</h3>
                        <p className="text-xs text-[var(--text-secondary)] font-mono tabular-nums">
                          Available: {formatUsdc(m.availableLiquidity)} · Borrow{" "}
                          {formatRayPercent(m.borrowAprRay)} APR
                        </p>
                      </div>

                      <Link href={`/app/borrow?market=${m.descriptor.key}`} className="block">
                        <button
                          type="button"
                          className="w-full py-2.5 px-4 rounded-full bg-[var(--brand-blue-tint)] hover:bg-[#0047FF] text-[#0047FF] hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                        >
                          Borrow Against Collateral
                        </button>
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>

            <p className="text-[11px] text-[var(--text-muted)]">
              All values above are live Base Sepolia testnet reads (chainId 84532). Mock B20 tokens
              are clearly labeled test assets — not real equities.
            </p>
          </div>
        </section>

        {/* SECTION 8: Split Orbital Verification Band (Pure White) */}
        <section className="bg-[var(--bg-surface)] py-20 sm:py-24 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-5 space-y-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#0047FF]">
                Security &amp; Invariants
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-[-0.03em] leading-[1.1]">
                Every invariant.
                <br />
                Verified onchain.
              </h2>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                Non-negative pool cash, bounded liquidation seizures, exact reserve-plus-supplier
                interest conservation, B20 multiplier integrity, and reentrancy defense — verified
                across 2,048 randomized Foundry stateful calls and live Base Sepolia integration tests.
              </p>
              <div>
                <Link href="/app/transparency">
                  <Button size="md">Inspect Transparency Report</Button>
                </Link>
              </div>
            </div>

            {/* Orbital Diagram with 4 Merged Orbs around Convergence Lens */}
            <div className="lg:col-span-7 flex flex-col items-center">
              <div className="relative w-72 h-72 sm:w-80 sm:h-80 flex items-center justify-center">
                <div className="absolute inset-2 rounded-full border border-dashed border-[#0047FF]/25 bg-[var(--bg-canvas)]/70" />
                <div className="absolute inset-12 rounded-full border border-[#0047FF]/18 bg-[var(--bg-surface)] shadow-[0_12px_36px_-10px_rgba(0,71,255,0.12)]" />
                <div className="relative z-10 flex flex-col items-center gap-1.5">
                  <BrandLogo compact />
                  <span className="text-[11px] font-mono font-semibold text-[#0047FF]">
                    20 Invariants
                  </span>
                </div>

                <img
                  src="/brand/mascots/mascot-nvda.png"
                  alt="NVDA Orb"
                  width={68}
                  height={68}
                  className="w-16 h-16 object-contain absolute -top-2 left-8 animate-orb-float"
                />
                <img
                  src="/brand/mascots/mascot-msft.png"
                  alt="MSFT Orb"
                  width={68}
                  height={68}
                  className="w-16 h-16 object-contain absolute top-6 -right-1 animate-orb-float-delay"
                />
                <img
                  src="/brand/mascots/mascot-amzn.png"
                  alt="AMZN Orb"
                  width={68}
                  height={68}
                  className="w-16 h-16 object-contain absolute bottom-2 left-2 animate-orb-float-slow"
                />
                <img
                  src="/brand/mascots/mascot-tsla.png"
                  alt="TSLA Orb"
                  width={68}
                  height={68}
                  className="w-16 h-16 object-contain absolute -bottom-1 right-6 animate-orb-float"
                />
              </div>
              <p className="text-[11px] font-mono text-[var(--text-muted)] mt-4">
                17 Foundry Suites · 256 Fuzz Runs · 13 Live Base Sepolia SDK Tests
              </p>
            </div>
          </div>
        </section>

        {/* SECTION 9: Full-Bleed Base Cobalt Blue 3-Card Visual Showcase */}
        <section className="merged-blue-band py-20 sm:py-24 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto space-y-10">
            <div className="max-w-2xl space-y-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/75">
                Protocol Mechanics
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-[-0.03em] leading-[1.1] text-white">
                Stocks. Credit.
                <br />
                And onchain clarity.
              </h2>
              <p className="text-sm text-white/80">
                Built cleanly around real lending primitives — no fabricated yield, no hidden queues.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Card 1: Deep Blue Glass */}
              <div className="space-y-4">
                <div className="h-56 rounded-3xl bg-white/10 border border-white/20 flex items-center justify-center p-6 overflow-hidden">
                  <div className="flex items-end -space-x-5">
                    <img
                      src="/brand/mascots/mascot-aapl.png"
                      alt="AAPL Orb"
                      width={96}
                      height={96}
                      className="w-24 h-24 object-contain"
                    />
                    <img
                      src="/brand/mascots/mascot-msft.png"
                      alt="MSFT Orb"
                      width={112}
                      height={112}
                      className="w-28 h-28 object-contain -translate-y-2 z-10"
                    />
                    <img
                      src="/brand/mascots/mascot-amzn.png"
                      alt="AMZN Orb"
                      width={96}
                      height={96}
                      className="w-24 h-24 object-contain"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-base font-bold text-white">ERC-4626 Supply Vaults</h3>
                  <p className="text-xs text-white/80 leading-relaxed">
                    Suppliers receive composable vault shares accruing 90% of realized borrower
                    interest, with withdrawals strictly bounded by free liquidity.
                  </p>
                </div>
              </div>

              {/* Card 2: Crisp Pure White Contrast Centerpiece */}
              <div className="space-y-4">
                <div className="h-56 rounded-3xl bg-white text-[#0A1024] p-5 flex flex-col justify-between shadow-[0_18px_40px_-14px_rgba(0,0,0,0.3)]">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs bg-[#F4F7FF] rounded-xl px-3 py-2 font-mono">
                      <span className="font-sans text-slate-500">0% Util</span>
                      <span className="font-bold text-[#0047FF]">2.00% APR</span>
                    </div>
                    <div className="flex items-center justify-between text-xs bg-[#EBF1FF] rounded-xl px-3 py-2 font-mono">
                      <span className="font-sans text-slate-600">80% Optimal Kink</span>
                      <span className="font-bold text-[#0047FF]">10.00% APR</span>
                    </div>
                    <div className="flex items-center justify-between text-xs bg-[#F4F7FF] rounded-xl px-3 py-2 font-mono">
                      <span className="font-sans text-slate-500">100% Util</span>
                      <span className="font-bold text-slate-900">46.00% APR</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-center gap-3">
                    <img
                      src="/brand/mascots/mascot-tsla.png"
                      alt="TSLA Orb"
                      width={52}
                      height={52}
                      className="w-12 h-12 object-contain"
                    />
                    <img
                      src="/brand/mascots/mascot-nvda.png"
                      alt="NVDA Orb"
                      width={52}
                      height={52}
                      className="w-12 h-12 object-contain"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-base font-bold text-white">Kinked Utilization Rates</h3>
                  <p className="text-xs text-white/80 leading-relaxed">
                    Fixed-point RAY interest accrual before every state change — honest APR vs.
                    estimated APY labeling across every screen.
                  </p>
                </div>
              </div>

              {/* Card 3: Deep Blue Glass */}
              <div className="space-y-4">
                <div className="h-56 rounded-3xl bg-white/10 border border-white/20 flex items-center justify-center p-6 overflow-hidden">
                  <div className="flex items-end -space-x-5">
                    <img
                      src="/brand/mascots/mascot-nvda.png"
                      alt="NVDA Orb"
                      width={96}
                      height={96}
                      className="w-24 h-24 object-contain"
                    />
                    <img
                      src="/brand/mascots/mascot-tsla.png"
                      alt="TSLA Orb"
                      width={112}
                      height={112}
                      className="w-28 h-28 object-contain -translate-y-2 z-10"
                    />
                    <img
                      src="/brand/mascots/mascot-aapl.png"
                      alt="AAPL Orb"
                      width={96}
                      height={96}
                      className="w-24 h-24 object-contain"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-base font-bold text-white">Fail-Safe Oracle Policy</h3>
                  <p className="text-xs text-white/80 leading-relaxed">
                    Stale feeds, corporate-action halts, or Base L2 sequencer downtime fail closed
                    on borrowing and liquidations while preserving repayment.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 10: 5-Mascot Horizontal Showcase Strip (Pure White) */}
        <section className="bg-[var(--bg-surface)] py-20 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto space-y-10">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#0047FF]">
                  The Merged Orbs
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.03em]">
                  Five stock themes. One unified protocol.
                </h2>
              </div>
              <Link href="/app/markets">
                <Button size="sm">Explore Markets</Button>
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-6">
              {FIVE_ORBS.map((orb) => (
                <div key={orb.ticker} className="flex flex-col items-center text-center gap-2.5">
                  <img
                    src={orb.src}
                    alt={`${orb.ticker} Merged Orb`}
                    width={116}
                    height={116}
                    className="w-24 h-24 sm:w-28 sm:h-28 object-contain hover:scale-105 transition-transform"
                  />
                  <span className="font-mono text-sm font-bold">{orb.ticker}</span>
                  <span
                    className={
                      orb.live
                        ? "text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[var(--status-healthy-bg)] text-[var(--status-healthy)]"
                        : "text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[var(--bg-elevated)] text-[var(--text-muted)]"
                    }
                  >
                    {orb.status}
                  </span>
                </div>
              ))}
            </div>

            <p className="text-[11px] text-[var(--text-muted)]">
              mAAPL and mNVDA are live clearly labeled Base Sepolia test assets. MSFT, AMZN, and
              TSLA represent visual collateral themes planned for verified B20 allowlisting.
            </p>
          </div>
        </section>

        {/* SECTION 11: Compact Full-Bleed Base Cobalt Blue Final CTA Strip */}
        <section className="merged-blue-band py-14 sm:py-16 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/75">
                Base Sepolia Live · Chain ID 84532
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-white">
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
                  className="px-5 py-2.5 rounded-full border border-white/35 text-white hover:bg-white/10 text-sm font-medium transition-colors cursor-pointer"
                >
                  Inspect Contracts
                </button>
              </Link>
            </div>
          </div>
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
