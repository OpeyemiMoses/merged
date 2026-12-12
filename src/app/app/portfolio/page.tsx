"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { Coins, Landmark, Layers, Lock, Receipt, Wallet, Zap } from "lucide-react";
import { formatUnits } from "viem";
import { useAccount } from "wagmi";
import {
  DashboardCardMotion,
  DashboardEntrance,
  OrbInteractive,
} from "@/components/motion/MotionPrimitives";
import {
  AnimatedMetricValue,
  RiseText,
  WriteInText,
} from "@/components/motion/TextAnimations";
import {
  Button,
  Card,
  EmptyState,
  HealthBadge,
  Skeleton,
  SkeletonReveal,
} from "@/components/ui/Primitives";
import {
  useMarkets,
  useSupplierPositions,
  useUserPositions,
  useWalletTokenBalances,
} from "@/hooks/useMergedData";
import { formatBpsPercent, formatUsdc, formatWadUsd } from "@/lib/formatting/format";
import { getStockLogoForTokenAddress } from "@/lib/utils";

export default function PortfolioPage() {
  const { isConnected } = useAccount();
  const { data: markets } = useMarkets();
  const { data: positions, isLoading: posLoading } = useUserPositions();
  const { data: supplies, isLoading: supLoading } = useSupplierPositions();
  const { data: wallet } = useWalletTokenBalances();

  const totals = useMemo(() => {
    const colUsd = (positions ?? []).reduce((a, p) => a + p.collateralValueUsdWad, 0n);
    const debtUsdc = (positions ?? []).reduce((a, p) => a + p.debtAssets, 0n);
    const suppliedUsdc = (supplies ?? []).reduce((a, s) => a + s.underlyingClaimAssets, 0n);
    const availBorrow = (positions ?? []).reduce((a, p) => a + p.maxBorrowAssets, 0n);
    return { colUsd, debtUsdc, suppliedUsdc, availBorrow };
  }, [positions, supplies]);

  if (!isConnected) {
    return (
      <DashboardEntrance className="space-y-8">
        <div className="space-y-2">
          <RiseText
            as="h1"
            mode="mount"
            text="Portfolio"
            stagger={0.05}
            className="text-3xl font-bold tracking-tight"
          />
          <WriteInText
            as="p"
            mode="mount"
            delay={0.1}
            granularity="word"
            stepDelay={0.02}
            text="Track your supplied USDC vaults, locked stock collateral, open debt, and available borrowing power."
            className="text-sm text-[var(--text-secondary)]"
          />
        </div>
        <EmptyState
          title="Connect your Base Sepolia wallet"
          description="View your combined supplied USDC vault shares, locked stock collateral, active debt, and borrowing power across isolated and unified markets."
        />
      </DashboardEntrance>
    );
  }

  const activePositions = (positions ?? []).filter(
    (p) => p.collateralValueUsdWad > 0n || p.debtAssets > 0n
  );
  const activeSupplies = (supplies ?? []).filter((s) => s.shareBalance > 0n);

  return (
    <DashboardEntrance className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div className="space-y-2">
          <RiseText
            as="h1"
            mode="mount"
            text="Your Portfolio"
            stagger={0.05}
            className="text-3xl font-bold tracking-tight"
          />
          <WriteInText
            as="p"
            mode="mount"
            delay={0.1}
            granularity="word"
            stepDelay={0.02}
            text="Combined overview of supplied liquidity, locked stock collateral, open debt, and available borrowing power."
            className="text-sm text-[var(--text-secondary)] max-w-2xl"
          />
        </div>
        <div className="flex items-center gap-3">
          <Link href="/app/supply">
            <Button size="sm" variant="secondary">
              Supply USDC
            </Button>
          </Link>
          <Link href="/app/borrow">
            <Button size="sm">Borrow USDC</Button>
          </Link>
        </div>
      </div>

      {/* Aggregate Totals */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 tabular-nums">
        {[
          {
            label: "Supplied Liquidity Claim",
            num: Number(formatUnits(totals.suppliedUsdc, 6)),
            accent: false,
            icon: Coins,
          },
          {
            label: "Locked Collateral Value",
            num: Number(formatUnits(totals.colUsd, 18)),
            accent: false,
            icon: Lock,
          },
          {
            label: "Total Debt Outstanding",
            num: Number(formatUnits(totals.debtUsdc, 6)),
            accent: false,
            icon: Receipt,
          },
          {
            label: "Available Borrow Capacity",
            num: Number(formatUnits(totals.availBorrow, 6)),
            accent: true,
            icon: Zap,
          },
        ].map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <DashboardCardMotion key={stat.label} delay={idx * 0.05}>
              <Card className="p-6 space-y-2">
                <p className="text-xs text-[var(--text-secondary)] inline-flex items-center gap-1.5">
                  <Icon className="w-3.5 h-3.5 text-[#0047FF] shrink-0" aria-hidden="true" />
                  <WriteInText
                    as="span"
                    mode="mount"
                    text={stat.label}
                    granularity="char"
                    delay={idx * 0.06}
                    stepDelay={0.015}
                  />
                </p>
                <SkeletonReveal
                  isLoading={posLoading || supLoading}
                  skeleton={<Skeleton className="h-8 w-28" />}
                >
                  <p
                    className={
                      stat.accent
                        ? "text-2xl font-bold font-mono text-[#0047FF]"
                        : "text-2xl font-bold font-mono"
                    }
                  >
                    <AnimatedMetricValue
                      value={stat.num}
                      prefix="$"
                      decimals={2}
                      delay={idx * 0.06 + 0.04}
                      mode="mount"
                    />
                  </p>
                </SkeletonReveal>
              </Card>
            </DashboardCardMotion>
          );
        })}
      </div>

      {/* Borrowing Positions */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold inline-flex items-center gap-2">
          <Landmark className="w-4 h-4 text-[#0047FF]" aria-hidden="true" />
          Borrowing Positions
        </h2>
        <SkeletonReveal
          isLoading={posLoading}
          skeleton={
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {[0, 1].map((i) => (
                <Card key={i} className="p-6 space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <Skeleton className="w-11 h-11 rounded-full" />
                      <div className="space-y-1.5">
                        <Skeleton className="h-4 w-36" />
                        <Skeleton className="h-3 w-24" />
                      </div>
                    </div>
                    <Skeleton className="h-6 w-24 rounded-full" />
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                  <Skeleton className="h-9 w-full rounded-xl" />
                </Card>
              ))}
            </div>
          }
        >
          {activePositions.length === 0 ? (
            <EmptyState
              title="No active borrowing positions"
              description="Deposit allowlisted mAAPL or mNVDA collateral to open an isolated or unified portfolio loan."
              action={
                <Link href="/app/borrow">
                  <Button size="sm">Open Borrow Position</Button>
                </Link>
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {activePositions.map((pos, idx) => {
                const m = markets?.find((x) => x.descriptor.id === pos.marketId);
                return (
                  <DashboardCardMotion key={pos.marketId} delay={idx * 0.06}>
                    <Card className="p-6 space-y-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <OrbInteractive
                            src={getStockLogoForTokenAddress(m?.descriptor.isolatedCollateralAddress ?? null)}
                            alt={m?.descriptor.name ?? "Position"}
                            size={44}
                            tilt={idx % 2 === 0 ? -6 : 6}
                            className="w-11 h-11"
                          />
                          <div>
                            <p className="text-sm font-semibold">{m?.descriptor.name ?? pos.marketType}</p>
                            <p className="text-xs text-[var(--text-muted)]">
                              Current LTV: {formatBpsPercent(pos.currentLtvBps)}
                            </p>
                          </div>
                        </div>
                        <HealthBadge healthFactorWad={pos.healthFactorWad} />
                      </div>

                      <div className="grid grid-cols-3 gap-3 text-xs font-mono tabular-nums">
                        <div>
                          <span className="font-sans text-[var(--text-muted)] block">Collateral</span>
                          {formatWadUsd(pos.collateralValueUsdWad)}
                        </div>
                        <div>
                          <span className="font-sans text-[var(--text-muted)] block">Debt</span>
                          {formatUsdc(pos.debtAssets)}
                        </div>
                        <div>
                          <span className="font-sans text-[var(--text-muted)] block">Max Borrow</span>
                          {formatUsdc(pos.maxBorrowAssets)}
                        </div>
                      </div>

                      <Link href={`/app/positions/${m?.descriptor.key ?? pos.marketId}`} className="block">
                        <Button size="sm" variant="secondary" className="w-full">
                          Open Position Details &amp; Repay
                        </Button>
                      </Link>
                    </Card>
                  </DashboardCardMotion>
                );
              })}
            </div>
          )}
        </SkeletonReveal>
      </section>

      {/* Supplied Vault Positions */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold inline-flex items-center gap-2">
          <Layers className="w-4 h-4 text-[#0047FF]" aria-hidden="true" />
          Supplied USDC Vaults
        </h2>
        {supLoading ? (
          <Skeleton className="h-24 w-full" />
        ) : activeSupplies.length === 0 ? (
          <EmptyState
            title="No supplied vault shares"
            description="Deposit USDC into a lending vault to start earning realized borrower interest."
            action={
              <Link href="/app/supply">
                <Button size="sm" variant="secondary">
                  Supply USDC
                </Button>
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {activeSupplies.map((s) => {
              const m = markets?.find((x) => x.descriptor.id === s.marketId);
              return (
                <Card key={s.marketId} className="p-4 space-y-3">
                  <p className="text-sm font-semibold">{m?.descriptor.name ?? "Supply Vault"}</p>
                  <div className="space-y-1 text-xs font-mono tabular-nums">
                    <div className="flex justify-between">
                      <span className="font-sans text-[var(--text-muted)]">Underlying Claim</span>
                      <span>{formatUsdc(s.underlyingClaimAssets)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-sans text-[var(--text-muted)]">Free Withdraw</span>
                      <span>{formatUsdc(s.maxWithdrawableAssets)}</span>
                    </div>
                  </div>
                  <Link href={`/app/supply?market=${m?.descriptor.key ?? ""}`} className="block">
                    <Button size="sm" variant="secondary" className="w-full">
                      Manage Supply
                    </Button>
                  </Link>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Wallet Balances */}
      {wallet ? (
        <Card className="p-6 space-y-4">
          <h2 className="text-sm font-semibold inline-flex items-center gap-2">
            <Wallet className="w-4 h-4 text-[#0047FF]" aria-hidden="true" />
            Unstaked Wallet Balances
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-mono tabular-nums">
            <div className="p-3 rounded-lg bg-[var(--bg-elevated)]">
              <span className="font-sans text-[var(--text-muted)] block">mUSDC</span>
              <span className="text-sm font-semibold">{formatUsdc(wallet.usdcBalance)}</span>
            </div>
            <div className="p-3 rounded-lg bg-[var(--bg-elevated)]">
              <span className="font-sans text-[var(--text-muted)] block">mAAPL</span>
              <span className="text-sm font-semibold">
                {Number(formatUnits(wallet.aapl.rawBalance, 18)).toFixed(4)} raw
              </span>
            </div>
            <div className="p-3 rounded-lg bg-[var(--bg-elevated)]">
              <span className="font-sans text-[var(--text-muted)] block">mNVDA</span>
              <span className="text-sm font-semibold">
                {Number(formatUnits(wallet.nvda.rawBalance, 18)).toFixed(4)} raw
              </span>
            </div>
          </div>
        </Card>
      ) : null}
    </DashboardEntrance>
  );
}
