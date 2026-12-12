"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, ShieldAlert, X } from "lucide-react";
import { BrandLogo } from "@/components/layout/BrandLogo";
import { WrongNetworkBanner } from "@/components/ui/Primitives";
import { WalletControls } from "@/components/wallet/WalletControls";
import { cn } from "@/lib/utils";

const APP_NAV = [
  { href: "/app/overview", label: "Overview" },
  { href: "/app/markets", label: "Markets" },
  { href: "/app/borrow", label: "Borrow" },
  { href: "/app/supply", label: "Supply" },
  { href: "/app/portfolio", label: "Portfolio" },
  { href: "/app/activity", label: "Activity" },
  { href: "/app/transparency", label: "Transparency" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Honest Testnet Posture Strip */}
      <div className="bg-[#0047FF] text-white/90 px-4 py-1.5 text-center text-[11px] sm:text-xs">
        <span className="inline-flex items-center gap-1.5 flex-wrap justify-center">
          <ShieldAlert className="w-3.5 h-3.5 text-white shrink-0" aria-hidden="true" />
          <span>
            <strong className="text-white">Base Sepolia Testnet Demonstrator</strong> — Unaudited
            hackathon prototype · Mock B20 tokens are test assets, not real stocks · Not available
            to US users.
          </span>
        </span>
      </div>

      {/* Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/92 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6 min-w-0">
            <Link href="/" className="flex items-center gap-2 shrink-0" aria-label="Merged Home">
              <BrandLogo />
            </Link>

            <nav aria-label="Primary application navigation" className="hidden lg:flex items-center gap-1">
              {APP_NAV.map((item) => {
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "px-3 py-1.5 rounded-lg text-sm font-medium transition-colors",
                      active
                        ? "bg-[var(--brand-blue-tint)] text-[#3B82F6]"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <WalletControls />
            <button
              type="button"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden p-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen ? (
          <nav
            aria-label="Mobile navigation"
            className="lg:hidden border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 grid grid-cols-2 gap-1.5"
          >
            {APP_NAV.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    "px-3 py-2 rounded-lg text-sm font-medium",
                    active
                      ? "bg-[var(--brand-blue-tint)] text-[#3B82F6]"
                      : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        ) : null}
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <WrongNetworkBanner />
        {children}
      </main>

      {/* Distinct Institutional Obsidian Footer */}
      <footer className="bg-[#090C14] text-slate-400 border-t-2 border-[#0047FF] py-8 px-4 sm:px-6 text-xs mt-10">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandLogo compact forceVariant="dark" />
            <span>Merged · Non-custodial stock-collateralized lending on Base Sepolia (84532)</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/app/transparency" className="hover:text-white transition-colors">
              Contracts &amp; Oracles
            </Link>
            <a
              href="https://github.com/OpeyemiMoses/merged"
              target="_blank"
              rel="noreferrer"
              className="hover:text-white transition-colors"
            >
              GitHub
            </a>
            <a
              href="https://sepolia.basescan.org/address/0x1c04AB593c40A8c4d9713402b8CF2b9045931aBb"
              target="_blank"
              rel="noreferrer"
              className="hover:text-white transition-colors"
            >
              BaseScan
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
