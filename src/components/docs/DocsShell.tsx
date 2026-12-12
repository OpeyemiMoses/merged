"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  ExternalLink,
  Menu,
  Moon,
  Search,
  Sun,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/layout/BrandLogo";
import { useTheme } from "@/components/providers/AppProviders";
import { GitHubIcon } from "@/components/ui/Primitives";
import { cn } from "@/lib/utils";

export interface TocItem {
  id: string;
  label: string;
}

interface NavGroup {
  title: string;
  items: Array<{ label: string; href: string }>;
}

const TOP_TABS = [
  { label: "Overview", href: "/docs", matchPath: "/docs" },
  { label: "How to Use", href: "/how-to-use", matchPath: "/how-to-use" },
  { label: "Borrowing", href: "/docs#borrowing", matchPath: "" },
  { label: "Supplying", href: "/docs#supply-vaults", matchPath: "" },
  { label: "Repay Agent", href: "/docs#repay-agent", matchPath: "" },
  { label: "Privacy Policy", href: "/privacy", matchPath: "/privacy" },
  { label: "Disclaimer", href: "/disclaimer", matchPath: "/disclaimer" },
] as const;

const SIDEBAR_GROUPS: readonly NavGroup[] = [
  {
    title: "Start here",
    items: [
      { label: "Overview", href: "/docs#overview" },
      { label: "How Merged works", href: "/docs#how-merged-works" },
      { label: "How to Use", href: "/how-to-use" },
    ],
  },
  {
    title: "Core features",
    items: [
      { label: "Supported stocks", href: "/docs#supported-stocks" },
      { label: "Borrowing USDC", href: "/docs#borrowing" },
      { label: "Unified portfolio", href: "/docs#unified-portfolio" },
      { label: "Supply vaults", href: "/docs#supply-vaults" },
      { label: "Repay Agent", href: "/docs#repay-agent" },
    ],
  },
  {
    title: "Rates & safety",
    items: [
      { label: "Interest rates & fees", href: "/docs#rates-and-fees" },
      { label: "Health Factor & liquidations", href: "/docs#health-factor" },
      { label: "Security & custody", href: "/docs#security" },
    ],
  },
  {
    title: "Legal & policies",
    items: [
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Disclaimer", href: "/disclaimer" },
    ],
  },
];

const SEARCH_ENTRIES = [
  {
    title: "What is Merged?",
    section: "Documentation",
    href: "/docs#overview",
    summary: "Borrow USDC against tokenized stocks on Base without selling your shares.",
  },
  {
    title: "How Merged works",
    section: "Documentation",
    href: "/docs#how-merged-works",
    summary: "Deposit stock collateral, borrow USDC with no maturity date, and repay anytime.",
  },
  {
    title: "Supported stocks",
    section: "Documentation",
    href: "/docs#supported-stocks",
    summary: "Apple, NVIDIA, Microsoft, Amazon, Tesla, and Google collateral limits and thresholds.",
  },
  {
    title: "Borrowing USDC (Isolated Pools)",
    section: "Documentation",
    href: "/docs#borrowing",
    summary: "Dedicated single-stock borrowing pools with live prices and clear loan limits.",
  },
  {
    title: "Unified Portfolio Credit",
    section: "Documentation",
    href: "/docs#unified-portfolio",
    summary: "Combine multiple stocks in one credit line with a 60% single-stock concentration cap.",
  },
  {
    title: "Supply Vaults (Earn Yield)",
    section: "Documentation",
    href: "/docs#supply-vaults",
    summary: "Deposit USDC to earn yield strictly from real borrower interest with flexible withdrawals.",
  },
  {
    title: "Merged Repay Agent",
    section: "Documentation",
    href: "/docs#repay-agent",
    summary: "Repay by plain-English command or arm 24/7 automatic Health Factor protection.",
  },
  {
    title: "Interest rates & fees",
    section: "Documentation",
    href: "/docs#rates-and-fees",
    summary: "Variable rates starting at 2% APR with zero origination fees and zero late fees.",
  },
  {
    title: "Health Factor & liquidations",
    section: "Documentation",
    href: "/docs#health-factor",
    summary: "How collateral safety is tracked and what happens if Health Factor reaches 1.00.",
  },
  {
    title: "Security & self-custody",
    section: "Documentation",
    href: "/docs#security",
    summary: "Non-custodial ownership, live price protection, and automatic pause safeguards.",
  },
  {
    title: "How to Use Merged (Step-by-Step Guide)",
    section: "Guide",
    href: "/how-to-use",
    summary: "Connect your wallet, claim test tokens, borrow USDC, supply liquidity, and arm the Repay Agent.",
  },
  {
    title: "Claiming free test tokens",
    section: "Guide",
    href: "/how-to-use#mint-tokens",
    summary: "Mint 10,000 test USDC and 50 shares of all 6 stocks directly to your connected wallet.",
  },
  {
    title: "Setting up Automatic Repay Protection",
    section: "Guide",
    href: "/how-to-use#repay-agent-guide",
    summary: "Set a spending cap and Health Factor trigger so your loan stays protected 24/7.",
  },
  {
    title: "Privacy Policy",
    section: "Legal",
    href: "/privacy",
    summary: "How Merged handles wallet information, public blockchain activity, and browser preferences.",
  },
  {
    title: "Disclaimer & Risk Disclosures",
    section: "Legal",
    href: "/disclaimer",
    summary: "Testnet status, market and liquidation risks, non-custodial terms, and regional eligibility.",
  },
];

export function DocsShell({
  sectionLabel,
  title,
  description,
  toc,
  children,
}: {
  sectionLabel: string;
  title: string;
  description: string;
  toc: readonly TocItem[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTocId, setActiveTocId] = useState<string>(toc[0]?.id ?? "");

  useEffect(() => {
    setMounted(true);
  }, []);

  // Cmd+K / Ctrl+K shortcut for search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((open) => !open);
      } else if (e.key === "Escape") {
        setSearchOpen(false);
        setMobileNavOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Scroll-spy for right-hand "On this page" TOC
  useEffect(() => {
    if (toc.length === 0) return;
    setActiveTocId(toc[0]!.id);

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target.id) {
          setActiveTocId(visible[0].target.id);
        }
      },
      { rootMargin: "-120px 0px -60% 0px", threshold: 0.01 }
    );

    for (const item of toc) {
      const el = document.getElementById(item.id);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [toc]);

  const filteredSearch = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return SEARCH_ENTRIES;
    return SEARCH_ENTRIES.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.section.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const isSidebarItemActive = (href: string) => {
    const [itemPath, itemHash] = href.split("#");
    if (itemPath !== pathname) return false;
    if (!itemHash) return true;
    return activeTocId === itemHash;
  };

  return (
    <div className="min-h-screen overflow-x-clip bg-[var(--bg-surface)] text-[var(--text-primary)] transition-colors duration-200">
      {/* Sticky 2-Row Reference Docs Header */}
      <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 backdrop-blur-xl">
        <div className="mx-auto max-w-[1440px]">
          <div className="flex h-14 items-center gap-2 px-3 sm:px-5 lg:grid lg:h-16 lg:grid-cols-[1fr_minmax(0,440px)_1fr] lg:gap-6 lg:px-8">
            {/* Left: Mobile Drawer Button + Logo + Section Label */}
            <div className="flex min-w-0 items-center gap-2">
              <button
                type="button"
                aria-label="Open documentation menu"
                onClick={() => setMobileNavOpen(true)}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors lg:hidden cursor-pointer"
              >
                <Menu className="w-4 h-4" />
              </button>
              <div className="flex min-w-0 items-center gap-2.5">
                <Link href="/" aria-label="Merged Home" className="shrink-0">
                  <BrandLogo />
                </Link>
                <span className="h-4 w-px bg-[var(--border-strong)]" aria-hidden="true" />
                <span className="text-[16px] font-medium leading-none tracking-[-0.015em] text-[var(--text-secondary)] truncate">
                  {sectionLabel}
                </span>
              </div>
            </div>

            {/* Center: Search Bar */}
            <div className="hidden lg:block">
              <button
                type="button"
                aria-label="Search documentation"
                onClick={() => setSearchOpen(true)}
                className="group flex h-10 w-full items-center gap-2.5 rounded-xl border border-transparent bg-[var(--bg-elevated)] pl-3.5 pr-2.5 text-left text-[14px] text-[var(--text-muted)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface)] cursor-pointer"
              >
                <Search className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate">Search docs &amp; guides</span>
                <kbd className="inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 font-sans text-[11px] font-medium leading-none text-[var(--text-secondary)]">
                  ⌘K
                </kbd>
              </button>
            </div>

            {/* Right: Mobile Search + Theme Toggle + Open App */}
            <div className="ml-auto flex items-center justify-end gap-1.5 lg:ml-0 lg:gap-2">
              <button
                type="button"
                aria-label="Search documentation"
                onClick={() => setSearchOpen(true)}
                className="grid h-9 w-9 place-items-center rounded-xl text-[var(--text-secondary)] hover:text-[#0047FF] transition-colors lg:hidden cursor-pointer"
              >
                <Search className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={`Switch to ${mounted && theme === "dark" ? "light" : "dark"} mode`}
                className="grid h-9 w-9 place-items-center rounded-xl text-[var(--text-secondary)] hover:text-[#0047FF] transition-colors cursor-pointer"
              >
                {mounted && theme === "dark" ? (
                  <Sun className="w-4 h-4" />
                ) : (
                  <Moon className="w-4 h-4" />
                )}
              </button>
              <Link
                href="/app/overview"
                className="inline-flex h-9 items-center justify-center rounded-xl bg-[#0047FF] hover:bg-[#003BE0] px-4 text-[13px] font-semibold text-white transition-colors"
              >
                Launch App
              </Link>
            </div>
          </div>

          {/* Row 2: Horizontal Underline Tab Bar */}
          <div className="-mb-px overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <nav
              aria-label="Documentation sections"
              className="flex h-11 w-max items-stretch gap-6 px-4 sm:px-6 lg:h-12 lg:gap-8 lg:px-8"
            >
              {TOP_TABS.map((tab) => {
                const isActive = Boolean(tab.matchPath && pathname === tab.matchPath);
                return (
                  <Link
                    key={tab.href}
                    href={tab.href}
                    className={cn(
                      "relative flex items-center whitespace-nowrap text-[14px] transition-colors",
                      isActive
                        ? "font-semibold text-[#0047FF]"
                        : "text-[var(--text-secondary)] hover:text-[#0047FF]"
                    )}
                  >
                    {tab.label}
                    <span
                      aria-hidden="true"
                      className={cn(
                        "absolute inset-x-0 bottom-0 h-[2px] rounded-full transition-colors",
                        isActive ? "bg-[#0047FF]" : "bg-transparent"
                      )}
                    />
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>
      </header>

      {/* 3-Column Documentation Layout */}
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="lg:grid lg:grid-cols-[236px_minmax(0,1fr)] xl:grid-cols-[236px_minmax(0,1fr)_210px] lg:gap-10">
          {/* Left Sticky Sidebar */}
          <aside className="hidden lg:block">
            <div className="sticky top-[112px] flex h-[calc(100dvh-112px)] flex-col justify-between pb-6 pt-8">
              <nav
                aria-label="Sidebar navigation"
                className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-2"
              >
                {SIDEBAR_GROUPS.map((group) => (
                  <div key={group.title} className="mb-7 last:mb-0">
                    <p className="px-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
                      {group.title}
                    </p>
                    <ul className="mt-2 space-y-0.5">
                      {group.items.map((item) => {
                        const active = isSidebarItemActive(item.href);
                        return (
                          <li key={item.href}>
                            <Link
                              href={item.href}
                              className={cn(
                                "flex items-center rounded-xl px-3 py-2 text-[13.5px] leading-snug transition-colors",
                                active
                                  ? "bg-[var(--brand-blue-tint)] font-semibold text-[#0047FF]"
                                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                              )}
                            >
                              <span className="truncate">{item.label}</span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </nav>
            </div>
          </aside>

          {/* Center Reading Article */}
          <main className="min-w-0 py-10 sm:py-12">
            <article className="mx-auto max-w-[74ch]">
              <h1 className="font-display text-3xl sm:text-[40px] font-extrabold tracking-[-0.03em] leading-[1.1] text-[var(--text-primary)]">
                {title}
              </h1>
              <p className="mt-4 max-w-[64ch] text-pretty text-[17px] leading-[1.6] text-[var(--text-secondary)]">
                {description}
              </p>

              <div className="mt-10 space-y-12 text-[15.5px] leading-[26px] text-[var(--text-secondary)]">
                {children}
              </div>
            </article>
          </main>

          {/* Right Sticky "On this page" TOC */}
          <aside className="hidden xl:block">
            <div className="sticky top-[112px] max-h-[calc(100dvh-112px)] overflow-y-auto pb-12 pt-10">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
                On this page
              </p>
              <ul className="mt-3 space-y-1.5 border-l border-[var(--border-subtle)]">
                {toc.map((item) => {
                  const active = activeTocId === item.id;
                  return (
                    <li key={item.id}>
                      <a
                        href={`#${item.id}`}
                        className={cn(
                          "-ml-px block border-l-2 pl-3 py-0.5 text-[13px] leading-snug transition-colors",
                          active
                            ? "border-[#0047FF] font-semibold text-[#0047FF]"
                            : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        )}
                      >
                        {item.label}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          </aside>
        </div>
      </div>

      {/* Rounded Institutional Obsidian Footer (matching reference rhythm) */}
      <footer className="mx-auto w-full max-w-[1400px] px-4 pb-6 pt-16 sm:px-7 sm:pb-8 sm:pt-20">
        <div className="rounded-[28px] bg-[#090C14] border border-white/[0.08] text-white">
          <div className="mx-auto max-w-[1240px] px-6 py-12 sm:px-12 sm:py-16">
            <div className="grid gap-12 lg:grid-cols-[1.25fr_2fr]">
              <div>
                <Link href="/" className="inline-flex items-center">
                  <BrandLogo forceVariant="dark" />
                </Link>
                <p className="mt-5 max-w-[24ch] font-display text-[24px] font-light leading-[1.2] tracking-[-0.02em] text-white/80">
                  Your stocks. Your liquidity. Without selling.
                </p>
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <Link
                    href="/app/overview"
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#0047FF] hover:bg-[#003BE0] px-4 text-[13px] font-semibold text-white transition-colors"
                  >
                    Launch App
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  <Link
                    href="/how-to-use"
                    className="inline-flex h-10 items-center justify-center px-3 text-[13px] font-semibold text-white/80 hover:text-white transition-colors"
                  >
                    How to Use
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-8 text-[14px]">
                <div className="space-y-3">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-white/45">
                    Application
                  </p>
                  <ul className="space-y-2 text-white/70">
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
                        Borrow USDC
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

                <div className="space-y-3">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-white/45">
                    Resources
                  </p>
                  <ul className="space-y-2 text-white/70">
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
                      <Link href="/#faq" className="hover:text-white transition-colors">
                        FAQ
                      </Link>
                    </li>
                    <li>
                      <a
                        href="https://github.com/OpeyemiMoses/merged"
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
                      >
                        <GitHubIcon className="w-3.5 h-3.5" />
                        GitHub
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </li>
                  </ul>
                </div>

                <div className="space-y-3">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-white/45">
                    Legal
                  </p>
                  <ul className="space-y-2 text-white/70">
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
                  </ul>
                </div>
              </div>
            </div>

            <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[12px] text-white/45">
              <span>
                Merged is a non-custodial protocol currently operating on Base Sepolia testnet. Not
                available to US users.
              </span>
              <span className="shrink-0">Merged · Base</span>
            </div>
          </div>
        </div>
      </footer>

      {/* Mobile Sidebar Drawer */}
      <AnimatePresence>
        {mobileNavOpen ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#090C14]/55 backdrop-blur-sm lg:hidden"
            onClick={() => setMobileNavOpen(false)}
          >
            <motion.div
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              className="h-full w-72 bg-[var(--bg-surface)] border-r border-[var(--border-subtle)] p-5 overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-5 mb-5 border-b border-[var(--border-subtle)]">
                <BrandLogo />
                <button
                  type="button"
                  aria-label="Close navigation menu"
                  onClick={() => setMobileNavOpen(false)}
                  className="p-1.5 rounded-xl text-[var(--text-secondary)] hover:text-[#0047FF] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {SIDEBAR_GROUPS.map((group) => (
                <div key={group.title} className="mb-6 last:mb-0">
                  <p className="px-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
                    {group.title}
                  </p>
                  <ul className="mt-2 space-y-0.5">
                    {group.items.map((item) => {
                      const active = isSidebarItemActive(item.href);
                      return (
                        <li key={item.href}>
                          <Link
                            href={item.href}
                            onClick={() => setMobileNavOpen(false)}
                            className={cn(
                              "flex items-center rounded-xl px-3 py-2 text-[13.5px] leading-snug transition-colors",
                              active
                                ? "bg-[var(--brand-blue-tint)] font-semibold text-[#0047FF]"
                                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
                            )}
                          >
                            {item.label}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Instant Search Modal (Cmd+K) */}
      <AnimatePresence>
        {searchOpen ? (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Search documentation"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-[#090C14]/55 backdrop-blur-md"
            onClick={() => setSearchOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 6 }}
              transition={{ duration: 0.18 }}
              className="w-full max-w-xl rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[var(--border-subtle)]">
                <Search className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search docs, guides, rates, Repay Agent, privacy..."
                  className="flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
                />
                <button
                  type="button"
                  aria-label="Close search"
                  onClick={() => setSearchOpen(false)}
                  className="p-1 rounded-lg text-[var(--text-muted)] hover:text-[#0047FF] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="max-h-80 overflow-y-auto p-2 space-y-1">
                {filteredSearch.length === 0 ? (
                  <p className="px-4 py-8 text-center text-xs text-[var(--text-muted)]">
                    No matching topics found. Try searching for borrow, Repay Agent, or Health Factor.
                  </p>
                ) : (
                  filteredSearch.map((entry) => (
                    <button
                      key={entry.href}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        setSearchQuery("");
                        router.push(entry.href);
                      }}
                      className="w-full text-left px-3.5 py-2.5 rounded-xl hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer space-y-0.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[var(--text-primary)]">
                          {entry.title}
                        </span>
                        <span className="text-[11px] font-medium text-[#0047FF]">
                          {entry.section}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--text-secondary)] line-clamp-1">
                        {entry.summary}
                      </p>
                    </button>
                  ))
                )}
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

export function DocsSection({
  id,
  title,
  first = false,
  children,
}: {
  id: string;
  title: string;
  first?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      className={cn(
        "scroll-mt-32 space-y-5",
        !first && "pt-9 border-t border-[var(--border-subtle)]"
      )}
    >
      <h2 className="font-display text-[24px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
        {title}
      </h2>
      {children}
    </section>
  );
}

export function DocsAtAGlance({
  caption,
  cards,
}: {
  caption: string;
  cards: ReadonlyArray<{
    eyebrow: string;
    headline: string;
    boxLabel: string;
    boxValue: string;
    detail: string;
  }>;
}) {
  return (
    <figure className="my-8 rounded-[22px] border border-[var(--border-subtle)] p-2 sm:p-2.5">
      <figcaption className="px-3 pb-3 pt-2.5 sm:px-3.5">
        <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
          {caption}
        </span>
      </figcaption>
      <div className="grid gap-2.5 sm:grid-cols-3">
        {cards.map((card) => (
          <div
            key={card.headline}
            className="flex flex-col rounded-[16px] bg-[var(--bg-elevated)] p-5"
          >
            <span className="text-[13px] text-[var(--text-secondary)]">{card.eyebrow}</span>
            <span className="mt-2.5 block font-display text-[22px] font-semibold leading-tight tracking-[-0.02em] text-[var(--text-primary)]">
              {card.headline}
            </span>
            <div className="mt-4 flex flex-col gap-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3.5 py-3">
              <span className="text-[11.5px] text-[var(--text-muted)]">{card.boxLabel}</span>
              <span className="text-[13.5px] font-semibold text-[#0047FF] tabular-nums">
                {card.boxValue}
              </span>
            </div>
            <p className="mt-4 text-[13.5px] leading-[1.55] text-[var(--text-secondary)]">
              {card.detail}
            </p>
          </div>
        ))}
      </div>
    </figure>
  );
}

export function DocsCallout({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-[#0047FF]/20 bg-[var(--brand-blue-tint)] px-5 py-4 space-y-1.5">
      <p className="text-sm font-semibold text-[#0047FF]">{title}</p>
      <div className="text-[14px] leading-relaxed text-[var(--text-primary)]">{children}</div>
    </div>
  );
}
