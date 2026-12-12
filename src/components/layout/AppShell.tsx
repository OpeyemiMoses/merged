"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BarChart3,
  Briefcase,
  Coins,
  ExternalLink,
  Landmark,
  LayoutDashboard,
  Menu,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/layout/BrandLogo";
import { BlueDottedParticles } from "@/components/motion/BlueDottedParticles";
import { GitHubIcon, WrongNetworkBanner } from "@/components/ui/Primitives";
import { WalletControls } from "@/components/wallet/WalletControls";
import { cn } from "@/lib/utils";

const APP_NAV = [
  { href: "/app/overview", label: "Overview", icon: LayoutDashboard },
  { href: "/app/markets", label: "Markets", icon: BarChart3 },
  { href: "/app/borrow", label: "Borrow", icon: Landmark },
  { href: "/app/supply", label: "Supply", icon: Coins },
  { href: "/app/portfolio", label: "Portfolio", icon: Briefcase },
  { href: "/app/activity", label: "Activity", icon: Activity },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)] relative">
      {/* Animated Blue Dotted Particles Background */}
      <BlueDottedParticles density={44} />

      {/* Blended Sticky Top Navigation with Centered Links */}
      <header className="sticky top-0 z-40 merged-nav-blend">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-20 flex lg:grid lg:grid-cols-[1fr_auto_1fr] items-center justify-between gap-4">
          {/* Left: Brand Logo */}
          <div className="flex items-center justify-start">
            <Link href="/" className="flex items-center gap-2 shrink-0" aria-label="Merged Home">
              <BrandLogo />
            </Link>
          </div>

          {/* Center: Dashboard Navigation */}
          <nav
            aria-label="Primary application navigation"
            className="hidden lg:flex items-center justify-center gap-7"
          >
            {APP_NAV.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "inline-flex items-center gap-1.5 py-1.5 text-sm font-medium transition-colors merged-underline-hover",
                    active
                      ? "text-[#0047FF] merged-underline-active"
                      : "text-[var(--text-secondary)] hover:text-[#0047FF]"
                  )}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right: GitHub + Wallet Controls */}
          <div className="flex items-center justify-end gap-2.5">
            <a
              href="https://github.com/OpeyemiMoses/merged"
              target="_blank"
              rel="noreferrer"
              aria-label="Merged on GitHub"
              className="hidden sm:inline-flex p-2 rounded-xl text-[var(--text-secondary)] hover:text-[#0047FF] transition-colors"
            >
              <GitHubIcon className="w-4 h-4" />
            </a>
            <WalletControls />
            <button
              type="button"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden p-2 rounded-xl border border-[var(--border-subtle)] bg-transparent text-[var(--text-secondary)] hover:text-[#0047FF] transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen ? (
          <nav
            aria-label="Mobile navigation"
            className="lg:hidden bg-[var(--bg-canvas)]/95 backdrop-blur-xl px-5 py-4 grid grid-cols-2 gap-3"
          >
            {APP_NAV.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    "inline-flex items-center gap-2 py-2 text-sm font-medium w-fit merged-underline-hover transition-colors",
                    active
                      ? "text-[#0047FF] merged-underline-active"
                      : "text-[var(--text-secondary)] hover:text-[#0047FF]"
                  )}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        ) : null}
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-5 sm:px-8 py-8 sm:py-12 space-y-8">
        <WrongNetworkBanner />
        {children}
      </main>

      {/* Institutional Obsidian Footer */}
      <footer className="relative z-10 bg-[#090C14] text-slate-400 border-t-2 border-[#0047FF] py-8 px-5 sm:px-8 text-xs mt-14">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandLogo compact forceVariant="dark" />
            <span>
              Merged · Base Sepolia · Unaudited testnet · Not available to US users
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <a
              href="https://github.com/OpeyemiMoses/merged"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
            >
              <GitHubIcon className="w-3.5 h-3.5" />
              GitHub
            </a>
            <a
              href="https://sepolia.basescan.org/address/0x1c04AB593c40A8c4d9713402b8CF2b9045931aBb"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              BaseScan
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
