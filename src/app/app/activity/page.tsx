"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  CheckCircle2,
  ExternalLink,
  Landmark,
  Lock,
  RefreshCw,
  Unlock,
} from "lucide-react";
import { formatUnits } from "viem";
import { useAccount } from "wagmi";
import { DashboardEntrance } from "@/components/motion/MotionPrimitives";
import { RiseText, WriteInText } from "@/components/motion/TextAnimations";
import { Button, Card, EmptyState, Skeleton, SkeletonReveal } from "@/components/ui/Primitives";
import { getAllowlistedAssetByAddress } from "@/config/assets";
import { getMarketById } from "@/config/markets";
import { useProtocolActivity } from "@/hooks/useMergedData";
import { formatUsdc } from "@/lib/formatting/format";
import { cn, shortenAddress } from "@/lib/utils";
import type { ActivityEventType } from "@/types/protocol";

const EVENT_FILTERS: { id: "ALL" | ActivityEventType; label: string }[] = [
  { id: "ALL", label: "All Activity" },
  { id: "SUPPLY", label: "Supply" },
  { id: "WITHDRAW", label: "Withdraw" },
  { id: "COLLATERAL_DEPOSITED", label: "Collateral In" },
  { id: "COLLATERAL_WITHDRAWN", label: "Collateral Out" },
  { id: "BORROW", label: "Borrow" },
  { id: "REPAY", label: "Repay" },
  { id: "LIQUIDATION", label: "Liquidation" },
];

function EventTypeIcon({ type }: { type: ActivityEventType }) {
  switch (type) {
    case "SUPPLY":
      return <ArrowDownToLine className="w-3.5 h-3.5 text-[var(--status-healthy)] shrink-0" />;
    case "WITHDRAW":
      return <ArrowUpFromLine className="w-3.5 h-3.5 text-[#0047FF] shrink-0" />;
    case "COLLATERAL_DEPOSITED":
      return <Lock className="w-3.5 h-3.5 text-[#0047FF] shrink-0" />;
    case "COLLATERAL_WITHDRAWN":
      return <Unlock className="w-3.5 h-3.5 text-[var(--text-secondary)] shrink-0" />;
    case "BORROW":
      return <Landmark className="w-3.5 h-3.5 text-[#0047FF] shrink-0" />;
    case "REPAY":
      return <CheckCircle2 className="w-3.5 h-3.5 text-[var(--status-healthy)] shrink-0" />;
    case "LIQUIDATION":
      return <AlertTriangle className="w-3.5 h-3.5 text-[var(--status-danger)] shrink-0" />;
  }
}

export default function ActivityPage() {
  const { address, isConnected } = useAccount();
  const [typeFilter, setTypeFilter] = useState<"ALL" | ActivityEventType>("ALL");

  const { data: events, isLoading, error, refetch } = useProtocolActivity();

  const filtered = useMemo(() => {
    if (!events) return [];
    if (typeFilter === "ALL") return events;
    return events.filter((e) => e.type === typeFilter);
  }, [events, typeFilter]);

  if (!isConnected || !address) {
    return (
      <DashboardEntrance className="space-y-8">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight inline-flex items-center gap-2.5">
            <Activity className="w-7 h-7 text-[#0047FF]" aria-hidden="true" />
            <RiseText as="span" mode="mount" text="Your Activity" stagger={0.05} />
          </h1>
          <WriteInText
            as="p"
            mode="mount"
            delay={0.1}
            granularity="word"
            stepDelay={0.02}
            text="View your confirmed deposits, borrows, repayments, and withdrawals on Base Sepolia."
            className="text-sm text-[var(--text-secondary)]"
          />
        </div>
        <EmptyState
          title="Connect your wallet to view your activity"
          description="Only your own confirmed transactions appear here. Connect your Base Sepolia wallet to inspect your personal history."
        />
      </DashboardEntrance>
    );
  }

  return (
    <DashboardEntrance className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight inline-flex items-center gap-2.5">
            <Activity className="w-7 h-7 text-[#0047FF]" aria-hidden="true" />
            <RiseText as="span" mode="mount" text="Your Activity" stagger={0.05} />
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Confirmed transactions for{" "}
            <span className="font-mono text-[var(--text-primary)]">{shortenAddress(address)}</span>.
            Every entry links directly to BaseScan.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button size="sm" variant="secondary" onClick={() => refetch()}>
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-5 border-b border-[var(--border-subtle)] pb-3">
        {EVENT_FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setTypeFilter(f.id)}
            className={cn(
              "pb-1.5 text-xs font-semibold cursor-pointer transition-colors merged-underline-hover",
              typeFilter === f.id
                ? "text-[#0047FF] merged-underline-active"
                : "text-[var(--text-secondary)] hover:text-[#0047FF]"
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {error ? (
        <Card className="p-5 border-[var(--status-danger)]/40 bg-[var(--status-danger-bg)] text-sm">
          Failed to load your Base Sepolia activity: {error.message}
        </Card>
      ) : null}

      <SkeletonReveal
        isLoading={isLoading}
        skeleton={
          <Card className="p-5 space-y-3">
            {[0, 1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="flex items-center justify-between gap-4 py-2 border-b border-[var(--border-subtle)] last:border-b-0"
              >
                <div className="flex items-center gap-3">
                  <Skeleton className="w-7 h-7 rounded-lg" />
                  <div className="space-y-1.5">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-44" />
                  </div>
                </div>
                <Skeleton className="h-4 w-24" />
              </div>
            ))}
          </Card>
        }
      >
        {filtered.length === 0 ? (
          <EmptyState
            title="No activity yet"
            description="You have not submitted any matching transactions with this wallet yet. Supply USDC or deposit stock collateral to get started."
            action={
              <div className="flex flex-wrap items-center justify-center gap-3">
                <Link href="/app/borrow">
                  <Button size="sm">Borrow USDC</Button>
                </Link>
                <Link href="/app/supply">
                  <Button size="sm" variant="secondary">
                    Supply USDC
                  </Button>
                </Link>
              </div>
            }
          />
        ) : (
          <Card className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                  <th className="py-4 px-5">Action</th>
                  <th className="py-4 px-5">Market</th>
                  <th className="py-4 px-5">Amount</th>
                  <th className="py-4 px-5">Block</th>
                  <th className="py-4 px-5 text-right">Transaction</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] text-xs">
                {filtered.map((ev, idx) => {
                  const market = getMarketById(ev.marketId);
                  const isCollateral =
                    ev.type === "COLLATERAL_DEPOSITED" || ev.type === "COLLATERAL_WITHDRAWN";
                  const colCfg =
                    isCollateral && ev.tokenAddress
                      ? getAllowlistedAssetByAddress(ev.tokenAddress)
                      : undefined;
                  const formattedAmount = isCollateral
                    ? `${Number(formatUnits(ev.amount, 18)).toFixed(4)} ${colCfg?.symbol ?? "B20"}`
                    : `${formatUsdc(ev.amount)} mUSDC`;

                  return (
                    <motion.tr
                      key={`${ev.transactionHash}-${ev.logIndex}`}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.28, delay: Math.min(idx * 0.04, 0.32) }}
                      className="hover:bg-[var(--bg-elevated)]/40 transition-colors"
                    >
                      <td className="py-4 px-5 font-semibold">
                        <span className="inline-flex items-center gap-2">
                          <EventTypeIcon type={ev.type} />
                          {ev.type.replace(/_/g, " ")}
                        </span>
                      </td>
                      <td className="py-4 px-5 text-[var(--text-secondary)]">
                        {market?.name ?? shortenAddress(ev.marketId)}
                      </td>
                      <td className="py-4 px-5 font-mono tabular-nums font-medium">
                        {formattedAmount}
                      </td>
                      <td className="py-4 px-5 font-mono text-[var(--text-muted)] tabular-nums">
                        #{ev.blockNumber.toString()}
                      </td>
                      <td className="py-4 px-5 text-right">
                        <a
                          href={ev.explorerUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[#0047FF] hover:underline font-mono"
                        >
                          {shortenAddress(ev.transactionHash, 5)}
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </Card>
        )}
      </SkeletonReveal>
    </DashboardEntrance>
  );
}
