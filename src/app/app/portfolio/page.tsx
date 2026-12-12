"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { formatUnits } from "viem";
import { useAccount } from "wagmi";
import {
  Button,
  Card,
  EmptyState,
  HealthBadge,
  Skeleton,
} from "@/components/ui/Primitives";
import {
  useMarkets,
  useSupplierPositions,
  useUserPositions,
  useWalletTokenBalances,
} from "@/hooks/useMergedData";
import { formatBpsPercent, formatUsdc, formatWadUsd } from "@/lib/formatting/format";
import { getMascotForTokenAddress } from "@/lib/utils";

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
      <div className="space-y-6">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">Portfolio</h1>
        <EmptyState
          title="Connect your Base Sepolia wallet"
          description="View your combined supplied USDC vault shares, locked B20 stock collateral, active debt, and borrowing power across isolated and unified markets."
        />
      </div>
    );
  }

  const activePositions = (positions ?? []).filter(
    (p) => p.collateralValueUsdWad > 0n || p.debtAssets > 0n
  );
  const activeSupplies = (supplies ?? []).filter((s) => s.shareBalance > 0n);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">Your Portfolio</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Combined overview of supplied liquidity, locked B20 collateral, open debt, and available
            borrowing power.
          </p>
        </div>
        <div className="flex gap-2">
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
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
        <Card className="p-5 space-y-1">
          <p className="text-xs text-[var(--text-secondary)]">Supplied Liquidity Claim</p>
          <p className="text-2xl font-semibold font-mono">{formatUsdc(totals.suppliedUsdc)}</p>
        </Card>
        <Card className="p-5 space-y-1">
          <p className="text-xs text-[var(--text-secondary)]">Locked Collateral Value</p>
          <p className="text-2xl font-semibold font-mono">{formatWadUsd(totals.colUsd)}</p>
        </Card>
        <Card className="p-5 space-y-1">
          <p className="text-xs text-[var(--text-secondary)]">Total Debt Outstanding</p>
          <p className="text-2xl font-semibold font-mono">{formatUsdc(totals.debtUsdc)}</p>
        </Card>
        <Card className="p-5 space-y-1">
          <p className="text-xs text-[var(--text-secondary)]">Available Borrow Capacity</p>
          <p className="text-2xl font-semibold font-mono text-[#3B82F6]">
            {formatUsdc(totals.availBorrow)}
          </p>
        </Card>
      </div>

      {/* Borrowing Positions */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold">Borrowing Positions</h2>
        {posLoading ? (
          <Skeleton className="h-28 w-full" />
        ) : activePositions.length === 0 ? (
          <EmptyState
            title="No active borrowing positions"
            description="Deposit allowlisted mAAPL or mNVDA test collateral to open an isolated or unified portfolio loan."
            action={
              <Link href="/app/borrow">
                <Button size="sm">Open Borrow Position</Button>
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activePositions.map((pos) => {
              const m = markets?.find((x) => x.descriptor.id === pos.marketId);
              return (
                <Card key={pos.marketId} className="p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={getMascotForTokenAddress(m?.descriptor.isolatedCollateralAddress ?? null)}
                        alt={m?.descriptor.name ?? "Position"}
                        width={40}
                        height={40}
                        className="w-10 h-10 object-contain"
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

                  <div className="grid grid-cols-3 gap-2 text-xs font-mono tabular-nums">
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
              );
            })}
          </div>
        )}
      </section>

      {/* Supplied Vault Positions */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold">Supplied USDC Vaults</h2>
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
        <Card className="p-5 space-y-3">
          <h2 className="text-sm font-semibold">Unstaked Wallet Balances (Base Sepolia)</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-mono tabular-nums">
            <div className="p-3 rounded-lg bg-[var(--bg-elevated)]">
              <span className="font-sans text-[var(--text-muted)] block">Mock USDC (mUSDC)</span>
              <span className="text-sm font-semibold">{formatUsdc(wallet.usdcBalance)}</span>
            </div>
            <div className="p-3 rounded-lg bg-[var(--bg-elevated)]">
              <span className="font-sans text-[var(--text-muted)] block">Mock B20 mAAPL</span>
              <span className="text-sm font-semibold">
                {Number(formatUnits(wallet.aapl.rawBalance, 18)).toFixed(4)} raw
              </span>
            </div>
            <div className="p-3 rounded-lg bg-[var(--bg-elevated)]">
              <span className="font-sans text-[var(--text-muted)] block">Mock B20 mNVDA</span>
              <span className="text-sm font-semibold">
                {Number(formatUnits(wallet.nvda.rawBalance, 18)).toFixed(4)} raw
              </span>
            </div>
          </div>
        </Card>
      ) : null}
    </div>
  );
}
