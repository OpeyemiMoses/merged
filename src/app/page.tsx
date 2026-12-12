"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Layers,
  Lock,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
} from "lucide-react";
import { BrandLogo } from "@/components/layout/BrandLogo";
import { useTheme } from "@/components/providers/AppProviders";
import { Button, Card, OracleStatusBadge, Skeleton } from "@/components/ui/Primitives";
import { useMarkets } from "@/hooks/useMergedData";
import { formatRayPercent, formatUsdc } from "@/lib/formatting/format";

const MASCOT_LINEUP = [
  {
    ticker: "AAPL",
    label: "Live Base Sepolia (mAAPL)",
    live: true,
    vein: "Silver-Platinum Veins",
    accent: "#E2E8F0",
    src: "/brand/mascots/mascot-aapl.png",
    floatClass: "animate-orb-float",
  },
  {
    ticker: "NVDA",
    label: "Live Base Sepolia (mNVDA)",
    live: true,
    vein: "Emerald-Green Veins",
    accent: "#76B900",
    src: "/brand/mascots/mascot-nvda.png",
    floatClass: "animate-orb-float-delay",
  },
  {
    ticker: "MSFT",
    label: "Allowlist Archetype",
    live: false,
    vein: "Base Blue / Cyan Veins",
    accent: "#00A4EF",
    src: "/brand/mascots/mascot-msft.png",
    floatClass: "animate-orb-float-slow",
  },
  {
    ticker: "AMZN",
    label: "Allowlist Archetype",
    live: false,
    vein: "Solar Amber Veins",
    accent: "#FF9900",
    src: "/brand/mascots/mascot-amzn.png",
    floatClass: "animate-orb-float",
  },
  {
    ticker: "TSLA",
    label: "Allowlist Archetype",
    live: false,
    vein: "Kinetic Crimson Veins",
    accent: "#E82127",
    src: "/brand/mascots/mascot-tsla.png",
    floatClass: "animate-orb-float-delay",
  },
] as const;

const FAQS = [
  {
    q: "Is there a fixed loan repayment deadline?",
    a: "No. Merged is an open-ended lending protocol with no maturity date and no late-payment penalty. Variable interest accrues continuously while debt remains open, and you can repay partially or fully at any time.",
  },
  {
    q: "How are B20 corporate actions and multipliers handled?",
    a: "Collateral is identified strictly by verified contract address (never ticker alone). Contracts track raw custody while reading B20 share-equivalent balances (`toScaledBalance`) and respecting whether the configured Chainlink feed already incorporates the multiplier to prevent double-counting.",
  },
  {
    q: "Can suppliers always withdraw immediately?",
    a: "Suppliers receive ERC-4626 vault shares backed strictly by realized borrower interest. Immediate withdrawal is bounded by unborrowed free liquidity in the pool; if funds are actively borrowed, withdrawal waits for repayments or new supply.",
  },
  {
    q: "Is Merged live on Base Mainnet?",
    a: "No. Merged is an unaudited Base Stocks Maxxing Season prototype deployed strictly on Base Sepolia (chainId 84532) with clearly labeled mock B20 test assets. Mainnet execution is explicitly disabled until independent audits and legal review are completed.",
  },
];

export default function LandingPage() {
  const { theme, toggleTheme } = useTheme();
  const { data: markets, isLoading } = useMarkets();

  const totals = React.useMemo(() => {
    if (!markets) return null;
    let totalSupplied = 0n;
    let totalBorrowed = 0n;
    let totalAvailable = 0n;
    let healthyOracles = 0;
    let totalOracles = 0;

    for (const m of markets) {
      totalSupplied += m.totalSupplierAssets;
      totalBorrowed += m.totalBorrows;
      totalAvailable += m.availableLiquidity;
      for (const o of Object.values(m.oracles)) {
        totalOracles += 1;
        if (o.status === "HEALTHY") healthyOracles += 1;
      }
    }
    return { totalSupplied, totalBorrowed, totalAvailable, healthyOracles, totalOracles };
  }, [markets]);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Testnet Disclosure Strip */}
      <div className="bg-[#0052FF]/12 border-b border-[#0052FF]/25 px-4 py-1.5 text-center text-xs text-[var(--text-secondary)]">
        <strong className="text-[var(--text-primary)]">Base Sepolia Testnet Demonstrator</strong> ·
        Unaudited hackathon build · Mock B20 assets are test assets, not real stocks · Not available
        to US users.
      </div>

      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/92 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" aria-label="Merged Home">
            <BrandLogo />
          </Link>

          <nav aria-label="Landing navigation" className="hidden md:flex items-center gap-6 text-sm text-[var(--text-secondary)]">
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

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
              className="p-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <Link href="/app/overview">
              <Button size="md">
                Launch App
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="merged-grid-bg border-b border-[var(--border-subtle)]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-20 space-y-12">
            <div className="max-w-3xl space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--brand-blue-tint)] border border-[#0052FF]/30 text-xs font-medium text-[#3B82F6]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#0052FF]" aria-hidden="true" />
                Programmable Stock Markets · Live on Base Sepolia
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-semibold tracking-tight leading-[1.06]">
                Borrow USDC against tokenized stocks on Base —{" "}
                <span className="text-[#0052FF]">without selling them.</span>
              </h1>

              <p className="text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed max-w-2xl">
                Merged is a non-custodial, open-ended lending protocol engineered for Coinbase B20
                tokenized equities. Lock allowlisted stock collateral, borrow from transparent USDC
                pools with no fixed maturity date, and reclaim your shares after full repayment.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link href="/app/borrow">
                  <Button size="lg">
                    Borrow Against Collateral
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Button>
                </Link>
                <Link href="/app/supply">
                  <Button size="lg" variant="secondary">
                    Supply USDC Liquidity
                  </Button>
                </Link>
                <Link
                  href="/app/transparency"
                  className="text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] px-3 py-2 inline-flex items-center gap-1.5"
                >
                  Inspect Live Contracts
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>

            {/* 5 Transparent 3D Merged Orbs Showcase */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
                  The Merged Orbs · Stock Collateral Themes
                </div>
                <div className="text-xs text-[var(--text-secondary)]">
                  Live on Base Sepolia: <strong className="text-[var(--text-primary)]">mAAPL</strong> &amp;{" "}
                  <strong className="text-[var(--text-primary)]">mNVDA</strong> (test assets) ·
                  Additional archetypes previewed for future allowlisting
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                {MASCOT_LINEUP.map((orb) => (
                  <Card
                    key={orb.ticker}
                    className="p-4 flex flex-col items-center text-center gap-3 hover:border-[#0052FF]/60 transition-colors"
                  >
                    <div className="relative w-28 h-28 sm:w-32 sm:h-32 flex items-center justify-center">
                      <img
                        src={orb.src}
                        alt={`${orb.ticker} Merged Orb mascot with ${orb.vein}`}
                        width={128}
                        height={128}
                        className={`w-28 h-28 sm:w-32 sm:h-32 object-contain select-none ${orb.floatClass}`}
                      />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center justify-center gap-1.5">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: orb.accent }}
                          aria-hidden="true"
                        />
                        <span className="font-mono text-sm font-semibold">{orb.ticker}</span>
                      </div>
                      <p className="text-[11px] text-[var(--text-muted)]">{orb.vein}</p>
                      <span
                        className={
                          orb.live
                            ? "inline-block text-[11px] font-medium px-2 py-0.5 rounded-full bg-[var(--status-healthy-bg)] text-[var(--status-healthy)]"
                            : "inline-block text-[11px] font-medium px-2 py-0.5 rounded-full bg-[var(--bg-elevated)] text-[var(--text-muted)]"
                        }
                      >
                        {orb.label}
                      </span>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Live Base Sepolia Telemetry Pulse (Real Onchain Reads — Never Fabricated) */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Live Base Sepolia Onchain State
            </h2>
            <span className="text-xs font-mono text-[var(--text-muted)]">
              Direct RPC reads · Chain ID 84532 · Testnet Demo Liquidity
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="p-5 space-y-1">
              <p className="text-xs text-[var(--text-secondary)]">Total Supplied Liquidity (Testnet)</p>
              {isLoading || !totals ? (
                <Skeleton className="h-8 w-32 mt-1" />
              ) : (
                <p className="text-2xl font-semibold tabular-nums font-mono">
                  {formatUsdc(totals.totalSupplied)}
                </p>
              )}
              <p className="text-xs text-[var(--text-muted)]">Across 3 active USDC pools</p>
            </Card>

            <Card className="p-5 space-y-1">
              <p className="text-xs text-[var(--text-secondary)]">Available Immediate Liquidity</p>
              {isLoading || !totals ? (
                <Skeleton className="h-8 w-32 mt-1" />
              ) : (
                <p className="text-2xl font-semibold tabular-nums font-mono">
                  {formatUsdc(totals.totalAvailable)}
                </p>
              )}
              <p className="text-xs text-[var(--text-muted)]">Unborrowed free USDC cash</p>
            </Card>

            <Card className="p-5 space-y-1">
              <p className="text-xs text-[var(--text-secondary)]">Total Active Borrows</p>
              {isLoading || !totals ? (
                <Skeleton className="h-8 w-32 mt-1" />
              ) : (
                <p className="text-2xl font-semibold tabular-nums font-mono">
                  {formatUsdc(totals.totalBorrowed)}
                </p>
              )}
              <p className="text-xs text-[var(--text-muted)]">Open-ended variable-rate debt</p>
            </Card>

            <Card className="p-5 space-y-2">
              <p className="text-xs text-[var(--text-secondary)]">Oracle &amp; L2 Sequencer Guard</p>
              {isLoading || !totals ? (
                <Skeleton className="h-7 w-36" />
              ) : (
                <div className="flex items-center gap-2">
                  <OracleStatusBadge
                    status={
                      totals.healthyOracles === totals.totalOracles && totals.totalOracles > 0
                        ? "HEALTHY"
                        : "STALE"
                    }
                  />
                </div>
              )}
              <p className="text-xs text-[var(--text-muted)]">
                {totals
                  ? `${totals.healthyOracles}/${totals.totalOracles} configured feeds fresh`
                  : "Checking onchain feeds…"}
              </p>
            </Card>
          </div>
        </section>

        {/* Dual Market Architecture */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
          <div className="max-w-2xl space-y-2">
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight">
              Shared risk engine. Distinct market accounting.
            </h2>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Choose single-stock risk isolation or multi-asset portfolio borrowing — backed by
              strictly separated ERC-4626 vaults and onchain solvency invariants.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Card className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#3B82F6]">
                  <Lock className="w-4 h-4" aria-hidden="true" />
                  Isolated Markets
                </span>
                <span className="text-xs font-mono text-[var(--text-muted)]">mAAPL · mNVDA</span>
              </div>
              <h3 className="text-lg font-semibold">Dedicated risk perimeter per tokenized equity</h3>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                Each isolated market pairs one verified B20 contract address with its own USDC pool,
                independent kinked interest-rate curve, LTV, liquidation threshold, caps, and pause
                switches.
              </p>
              <ul className="space-y-2 text-xs text-[var(--text-secondary)]">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#0052FF]" aria-hidden="true" />
                  Zero cross-asset contagion between equities
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#0052FF]" aria-hidden="true" />
                  Independent ERC-4626 SupplyVault per market
                </li>
              </ul>
              <div className="pt-2">
                <Link href="/app/markets">
                  <Button size="sm" variant="secondary">
                    Browse Isolated Markets
                  </Button>
                </Link>
              </div>
            </Card>

            <Card className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#3B82F6]">
                  <Layers className="w-4 h-4" aria-hidden="true" />
                  Unified Portfolio Pool
                </span>
                <span className="text-xs font-mono text-[var(--text-muted)]">60% Conc. Cap</span>
              </div>
              <h3 className="text-lg font-semibold">Borrow across a diversified B20 basket</h3>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                Deposit multiple allowlisted B20 stock tokens into one portfolio account. Borrowing
                power enforces per-asset LTVs, a 60% concentration cap, fail-closed oracle validity,
                and full-portfolio withdrawal simulation.
              </p>
              <ul className="space-y-2 text-xs text-[var(--text-secondary)]">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#0052FF]" aria-hidden="true" />
                  Portfolio-wide Health Factor &amp; concentration limits
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#0052FF]" aria-hidden="true" />
                  Repayments always remain enabled during oracle outages
                </li>
              </ul>
              <div className="pt-2">
                <Link href="/app/borrow">
                  <Button size="sm">Open Portfolio Borrow</Button>
                </Link>
              </div>
            </Card>
          </div>
        </section>

        {/* Live Market Preview Table */}
        {markets && markets.length > 0 ? (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold">Active Base Sepolia Markets</h2>
              <Link
                href="/app/markets"
                className="text-xs font-medium text-[#3B82F6] hover:underline inline-flex items-center gap-1"
              >
                View all markets
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {markets.map((m) => (
                <Card key={m.descriptor.id} className="p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <img
                        src={
                          m.descriptor.key.includes("aapl")
                            ? "/brand/mascots/mascot-aapl.png"
                            : m.descriptor.key.includes("nvda")
                              ? "/brand/mascots/mascot-nvda.png"
                              : "/brand/mascots/mascot-msft.png"
                        }
                        alt={m.descriptor.name}
                        width={40}
                        height={40}
                        className="w-10 h-10 object-contain"
                      />
                      <div>
                        <p className="text-sm font-semibold">{m.descriptor.name}</p>
                        <p className="text-xs text-[var(--text-muted)]">{m.descriptor.marketType}</p>
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-xs tabular-nums">
                    <div>
                      <p className="text-[var(--text-muted)]">Available USDC</p>
                      <p className="font-mono font-semibold text-sm mt-0.5">
                        {formatUsdc(m.availableLiquidity)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[var(--text-muted)]">Borrow / Supply APR</p>
                      <p className="font-mono font-semibold text-sm mt-0.5">
                        {formatRayPercent(m.borrowAprRay)} / {formatRayPercent(m.supplyAprRay)}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Link href={`/app/markets/${m.descriptor.key}`} className="flex-1">
                      <Button size="sm" variant="secondary" className="w-full">
                        Inspect
                      </Button>
                    </Link>
                    <Link href={`/app/borrow?market=${m.descriptor.key}`} className="flex-1">
                      <Button size="sm" className="w-full">
                        Borrow
                      </Button>
                    </Link>
                  </div>
                </Card>
              ))}
            </div>
          </section>
        ) : null}

        {/* Safety & Verification */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
          <Card className="p-6 sm:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 border-[#0052FF]/30">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#3B82F6]">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                Onchain Risk &amp; Accounting Invariants
              </div>
              <h2 className="text-xl sm:text-2xl font-semibold">
                Every risk check enforced in Solidity — mirrored cleanly in TypeScript previews.
              </h2>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                Verified with 17 Foundry unit, fuzz (256 runs), and stateful invariant tests (2,048
                randomized calls) plus 13 TypeScript unit &amp; live Base Sepolia integration tests.
                Fake tickers are rejected by strict contract-address allowlisting.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link href="/app/transparency">
                <Button size="md" variant="secondary">
                  Protocol Transparency
                </Button>
              </Link>
              <Link href="/app/overview">
                <Button size="md">
                  Open Dashboard
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                </Button>
              </Link>
            </div>
          </Card>
        </section>

        {/* FAQ */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-5">
          <h2 className="text-2xl font-semibold">Frequently Asked Questions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {FAQS.map((item) => (
              <Card key={item.q} className="p-5 space-y-2">
                <h3 className="text-sm font-semibold">{item.q}</h3>
                <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                  {item.a}
                </p>
              </Card>
            ))}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--border-subtle)] py-8 px-4 sm:px-6 text-xs text-[var(--text-muted)]">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <BrandLogo />
            <p className="max-w-xl leading-relaxed">
              Merged is an unaudited Base Stocks Maxxing Season hackathon prototype deployed on Base
              Sepolia (84532). Not audited, insured, or legally approved. Not available to US users.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/app/overview" className="hover:text-[var(--text-primary)]">
              Overview
            </Link>
            <Link href="/app/markets" className="hover:text-[var(--text-primary)]">
              Markets
            </Link>
            <Link href="/app/transparency" className="hover:text-[var(--text-primary)]">
              Contracts
            </Link>
            <a
              href="https://github.com/OpeyemiMoses/merged"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[var(--text-primary)]"
            >
              GitHub
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
