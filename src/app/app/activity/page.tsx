"use client";

import React, { useMemo, useState } from "react";
import { ExternalLink, RefreshCw } from "lucide-react";
import { formatUnits } from "viem";
import { useAccount } from "wagmi";
import { Button, Card, EmptyState, Skeleton } from "@/components/ui/Primitives";
import { getAllowlistedAssetByAddress } from "@/config/assets";
import { getMarketById } from "@/config/markets";
import { useProtocolActivity } from "@/hooks/useMergedData";
import { formatUsdc } from "@/lib/formatting/format";
import { cn, shortenAddress } from "@/lib/utils";
import type { ActivityEventType } from "@/types/protocol";

const EVENT_FILTERS: { id: "ALL" | ActivityEventType; label: string }[] = [
  { id: "ALL", label: "All Events" },
  { id: "SUPPLY", label: "Supply" },
  { id: "WITHDRAW", label: "Withdraw" },
  { id: "COLLATERAL_DEPOSITED", label: "Collateral In" },
  { id: "COLLATERAL_WITHDRAWN", label: "Collateral Out" },
  { id: "BORROW", label: "Borrow" },
  { id: "REPAY", label: "Repay" },
  { id: "LIQUIDATION", label: "Liquidation" },
];

export default function ActivityPage() {
  const { isConnected } = useAccount();
  const [userOnly, setUserOnly] = useState(false);
  const [typeFilter, setTypeFilter] = useState<"ALL" | ActivityEventType>("ALL");

  const { data: events, isLoading, error, refetch } = useProtocolActivity(userOnly);

  const filtered = useMemo(() => {
    if (!events) return [];
    if (typeFilter === "ALL") return events;
    return events.filter((e) => e.type === typeFilter);
  }, [events, typeFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">Onchain Activity</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Live protocol events indexed directly from Base Sepolia logs — every entry links to its
            confirmed BaseScan transaction.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {isConnected ? (
            <div className="inline-flex p-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => setUserOnly(false)}
                className={cn(
                  "px-3 py-1 rounded-md text-xs font-medium cursor-pointer",
                  !userOnly ? "bg-[#0052FF] text-white" : "text-[var(--text-secondary)]"
                )}
              >
                All Protocol
              </button>
              <button
                type="button"
                onClick={() => setUserOnly(true)}
                className={cn(
                  "px-3 py-1 rounded-md text-xs font-medium cursor-pointer",
                  userOnly ? "bg-[#0052FF] text-white" : "text-[var(--text-secondary)]"
                )}
              >
                My Wallet
              </button>
            </div>
          ) : null}
          <Button size="sm" variant="secondary" onClick={() => refetch()}>
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Filter Chips */}
      <div className="flex flex-wrap gap-1.5">
        {EVENT_FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setTypeFilter(f.id)}
            className={cn(
              "px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors",
              typeFilter === f.id
                ? "border-[#0052FF] bg-[var(--brand-blue-tint)] text-[#3B82F6]"
                : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {error ? (
        <Card className="p-4 border-[var(--status-danger)]/40 bg-[var(--status-danger-bg)] text-sm">
          Failed to index Base Sepolia logs: {error.message}
        </Card>
      ) : null}

      {isLoading ? (
        <div className="space-y-2.5">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No matching onchain events"
          description="No confirmed protocol transactions matched the active filter within the last 40,000 Base Sepolia blocks."
        />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                <th className="py-3 px-4">Event</th>
                <th className="py-3 px-4">Market</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Account</th>
                <th className="py-3 px-4">Block</th>
                <th className="py-3 px-4 text-right">Transaction</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] text-xs">
              {filtered.map((ev) => {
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
                  <tr
                    key={`${ev.transactionHash}-${ev.logIndex}`}
                    className="hover:bg-[var(--bg-elevated)]/60"
                  >
                    <td className="py-3.5 px-4 font-semibold">{ev.type.replace(/_/g, " ")}</td>
                    <td className="py-3.5 px-4 text-[var(--text-secondary)]">
                      {market?.name ?? shortenAddress(ev.marketId)}
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums font-medium">
                      {formattedAmount}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[var(--text-secondary)]">
                      {shortenAddress(ev.actor)}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[var(--text-muted)] tabular-nums">
                      #{ev.blockNumber.toString()}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <a
                        href={ev.explorerUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[#3B82F6] hover:underline font-mono"
                      >
                        {shortenAddress(ev.transactionHash, 5)}
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
