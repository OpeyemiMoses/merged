"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BarChart3,
  Bot,
  Briefcase,
  Coins,
  ExternalLink,
  Landmark,
  LayoutDashboard,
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
  { href: "/app/agent", label: "Agent", icon: Bot },
  { href: "/app/portfolio", label: "Portfolio", icon: Briefcase },
  { href: "/app/activity", label: "Activity", icon: Activity },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="h-dvh overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)] relative">
      {/* Animated Blue Dotted Particles Background */}
      <BlueDottedParticles density={44} />

      {/* Fixed Transparent Top Navigation */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-transparent">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-20 flex lg:grid lg:grid-cols-[auto_1fr_auto] items-center justify-between gap-6">
          {/* Left: Brand Logo */}
          <div className="flex items-center justify-start shrink-0">
            <Link href="/" className="flex items-center gap-2 shrink-0" aria-label="Merged Home">
              <BrandLogo />
            </Link>
          </div>

          {/* Center: Desktop Dashboard Navigation */}
          <nav
            aria-label="Primary application navigation"
            className="hidden lg:flex items-center justify-center gap-5 xl:gap-7 lg:pr-4"
          >
            {APP_NAV.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "inline-flex items-center gap-1.5 py-1.5 text-sm font-medium whitespace-nowrap transition-colors merged-underline-hover",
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

          {/* Right: Wallet Controls */}
          <div className="flex items-center justify-end gap-2.5 shrink-0">
            <WalletControls />
          </div>
        </div>
      </header>

      {/* Scrollable Viewport with Smooth Top Alpha Fade under Fixed Transparent Nav */}
      <div className="merged-top-fade-scroll relative z-10 flex flex-col">
        {/* Main Content */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-5 sm:px-8 pt-28 sm:pt-36 pb-24 lg:pb-12 space-y-8">
          <WrongNetworkBanner />
          {children}
        </main>

        {/* Institutional Obsidian Footer (Desktop only; mobile uses fixed bottom nav) */}
        <footer className="hidden lg:block bg-[#090C14] text-slate-400 border-t-2 border-[#0047FF] py-8 px-5 sm:px-8 text-xs mt-14">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <BrandLogo compact forceVariant="dark" />
              <span>
                Merged · Base Sepolia · Unaudited testnet · Not available to US users
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-5">
              <Link href="/docs" className="hover:text-white transition-colors">
                Docs
              </Link>
              <Link href="/how-to-use" className="hover:text-white transition-colors">
                How to Use
              </Link>
              <Link href="/privacy" className="hover:text-white transition-colors">
                Privacy Policy
              </Link>
              <Link href="/disclaimer" className="hover:text-white transition-colors">
                Disclaimer
              </Link>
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

      {/* Fixed Bottom Navigation Bar on Mobile & Tablet */}
      <nav
        aria-label="Mobile bottom navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-[var(--bg-surface)]/92 backdrop-blur-xl border-t border-[var(--border-subtle)] shadow-[0_-8px_30px_rgba(11,15,25,0.08)]"
      >
        <div className="max-w-2xl mx-auto grid grid-cols-7 px-1 pt-1.5 pb-[calc(0.5rem+env(safe-area-inset-bottom))]">
          {APP_NAV.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl transition-colors",
                  active
                    ? "text-[#0047FF]"
                    : "text-[var(--text-secondary)] hover:text-[#0047FF]"
                )}
              >
                {active ? (
                  <span
                    aria-hidden="true"
                    className="absolute -top-1.5 w-6 h-0.5 rounded-full bg-[#0047FF]"
                  />
                ) : null}
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="text-[10px] font-medium leading-none tracking-tight truncate max-w-full">
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
