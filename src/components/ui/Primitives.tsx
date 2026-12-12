"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Info,
  Loader2,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { useAccount, useSwitchChain } from "wagmi";
import { BASE_SEPOLIA_CHAIN_ID, getTxExplorerUrl } from "@/config/chains";
import { formatHealthFactor } from "@/lib/formatting/format";
import { MAX_UINT256, WAD } from "@/lib/risk/riskEngine";
import { cn } from "@/lib/utils";
import type { OracleHealthStatus } from "@/types/protocol";

export function GitHubIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 0.297C5.37 0.297 0 5.67 0 12.297c0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  );
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "white";
  size?: "sm" | "md" | "lg";
}) {
  const base =
    "inline-flex items-center justify-center gap-2 font-semibold rounded-xl transition-all duration-200 active:scale-[0.98] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed";
  const variants = {
    primary:
      "bg-[#0047FF] hover:bg-[#0035CC] hover:-translate-y-0.5 text-white shadow-[0_6px_20px_-6px_rgba(0,71,255,0.55)] disabled:hover:translate-y-0",
    secondary:
      "bg-transparent hover:bg-transparent border-0 text-[var(--text-primary)] hover:text-[#0047FF] merged-underline-hover",
    ghost:
      "bg-transparent hover:bg-transparent text-[var(--text-secondary)] hover:text-[#0047FF] merged-underline-hover",
    danger: "bg-[#DC2626] hover:bg-[#B91C1C] text-white",
    white:
      "bg-white hover:bg-[#EEF3FF] hover:-translate-y-0.5 text-[#0047FF] shadow-[0_8px_24px_-8px_rgba(0,0,0,0.22)] disabled:hover:translate-y-0",
  };
  const sizes = {
    sm: "text-xs px-4 py-2 min-h-[36px]",
    md: "text-sm px-5 py-2.5 min-h-[42px]",
    lg: "text-sm px-6 py-3 min-h-[46px]",
  };

  return <button className={cn(base, variants[variant], sizes[size], className)} {...props} />;
}

export function Card({
  className,
  elevated = false,
  children,
}: {
  className?: string;
  elevated?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl transition-colors",
        elevated ? "merged-card-elevated" : "merged-card",
        className
      )}
    >
      {children}
    </div>
  );
}

export function OracleStatusBadge({ status }: { status: OracleHealthStatus }) {
  const isHealthy = status === "HEALTHY";
  const isWarn = status === "STALE" || status === "PAUSED";
  const Icon = isHealthy ? ShieldCheck : isWarn ? AlertTriangle : ShieldAlert;

  const labelMap: Record<OracleHealthStatus, string> = {
    HEALTHY: "Oracle Healthy",
    STALE: "Oracle Stale",
    SEQUENCER_DOWN: "Sequencer Down",
    PAUSED: "Oracle Paused",
    CORPORATE_ACTION_HALTED: "Corp Action Halt",
    INVALID_PRICE: "Invalid Price",
    UNCONFIGURED: "Unconfigured",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full whitespace-nowrap",
        isHealthy
          ? "bg-[var(--status-healthy-bg)] text-[var(--status-healthy)]"
          : isWarn
            ? "bg-[var(--status-warn-bg)] text-[var(--status-warn)]"
            : "bg-[var(--status-danger-bg)] text-[var(--status-danger)]"
      )}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{labelMap[status]}</span>
    </span>
  );
}

export function HealthBadge({ healthFactorWad }: { healthFactorWad: bigint }) {
  if (healthFactorWad === MAX_UINT256) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-[var(--status-info-bg)] text-[var(--status-info)] tabular-nums">
        <Info className="w-3.5 h-3.5" aria-hidden="true" />
        No Debt (∞)
      </span>
    );
  }

  const formatted = formatHealthFactor(healthFactorWad);
  const safe = healthFactorWad >= (13n * WAD) / 10n;
  const caution = healthFactorWad > WAD && !safe;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full tabular-nums",
        safe
          ? "bg-[var(--status-healthy-bg)] text-[var(--status-healthy)]"
          : caution
            ? "bg-[var(--status-warn-bg)] text-[var(--status-warn)]"
            : "bg-[var(--status-danger-bg)] text-[var(--status-danger)]"
      )}
    >
      {safe ? (
        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
      ) : (
        <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
      )}
      <span>
        HF {formatted} · {safe ? "Safe" : caution ? "Caution" : "Liquidatable"}
      </span>
    </span>
  );
}

export function TestAssetTag({ label = "Test asset, not a real stock" }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded bg-[var(--brand-blue-tint)] text-[#3B82F6] border border-[#0052FF]/25">
      {label}
    </span>
  );
}

export function Skeleton({
  className,
  variant = "default",
}: {
  className?: string;
  variant?: "default" | "onBlue";
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "rounded-lg",
        variant === "onBlue" ? "merged-skeleton-on-blue" : "merged-skeleton",
        className
      )}
    />
  );
}

/**
 * Smooth shimmer-skeleton to content reveal transition.
 * Crossfades and gently rises live content the moment onchain data arrives.
 */
export function SkeletonReveal({
  isLoading,
  skeleton,
  children,
  className,
}: {
  isLoading: boolean;
  skeleton: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      {isLoading ? (
        <motion.div
          key="skeleton"
          initial={{ opacity: 0.9 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.16 } }}
          className={className}
        >
          {skeleton}
        </motion.div>
      ) : (
        <motion.div
          key="content"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
          className={className}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function InfoTooltip({
  label,
  content,
  tone = "default",
}: {
  label: string;
  content: string;
  tone?: "default" | "onBlue";
}) {
  const [open, setOpen] = useState(false);

  return (
    <span
      className="relative inline-flex items-center"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        aria-label={`Explain ${label}`}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        className={cn(
          "inline-flex items-center justify-center rounded-full p-0.5 transition-colors cursor-pointer",
          tone === "onBlue"
            ? "text-white/65 hover:text-white"
            : "text-[var(--text-muted)] hover:text-[#0047FF]"
        )}
      >
        <Info className="w-3.5 h-3.5" aria-hidden="true" />
      </button>

      <AnimatePresence>
        {open ? (
          <motion.span
            role="tooltip"
            initial={{ opacity: 0, y: 6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.97 }}
            transition={{ duration: 0.16 }}
            className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2.5 z-40 w-60 rounded-xl bg-[#0A1024] text-white text-[11px] leading-relaxed font-sans font-normal p-3 shadow-xl border border-white/15 pointer-events-none"
          >
            {content}
          </motion.span>
        ) : null}
      </AnimatePresence>
    </span>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-8 text-center space-y-3">
      <p className="text-sm font-semibold text-[var(--text-primary)]">{title}</p>
      <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto leading-relaxed">
        {description}
      </p>
      {action ? <div className="pt-1">{action}</div> : null}
    </div>
  );
}

export function WrongNetworkBanner() {
  const { isConnected, chainId } = useAccount();
  const { switchChain, isPending } = useSwitchChain();

  if (!isConnected || chainId === BASE_SEPOLIA_CHAIN_ID) return null;

  return (
    <div
      role="alert"
      className="rounded-xl border border-[var(--status-warn)]/40 bg-[var(--status-warn-bg)] px-4 py-3 flex flex-wrap items-center justify-between gap-3"
    >
      <div className="flex items-center gap-2.5 text-xs sm:text-sm text-[var(--text-primary)]">
        <AlertTriangle className="w-4 h-4 text-[var(--status-warn)] shrink-0" aria-hidden="true" />
        <span>
          Connected to an unsupported network. Switch to <strong>Base Sepolia</strong> to continue.
        </span>
      </div>
      <Button
        size="sm"
        disabled={isPending}
        onClick={() => switchChain({ chainId: BASE_SEPOLIA_CHAIN_ID })}
      >
        {isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
        Switch to Base Sepolia
      </Button>
    </div>
  );
}

export interface TxFeedbackState {
  status: "idle" | "confirming" | "pending" | "success" | "error";
  label?: string;
  txHash?: string;
  error?: string;
}

export function TxFeedbackBanner({
  state,
  onReset,
}: {
  state: TxFeedbackState;
  onReset?: () => void;
}) {
  if (state.status === "idle") return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "rounded-xl border px-4 py-3 text-xs sm:text-sm flex flex-wrap items-center justify-between gap-3",
        state.status === "success"
          ? "border-[var(--status-healthy)]/35 bg-[var(--status-healthy-bg)]"
          : state.status === "error"
            ? "border-[var(--status-danger)]/35 bg-[var(--status-danger-bg)]"
            : "border-[#0052FF]/35 bg-[var(--brand-blue-tint)]"
      )}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        {state.status === "confirming" || state.status === "pending" ? (
          <Loader2 className="w-4 h-4 animate-spin text-[#0052FF] shrink-0" aria-hidden="true" />
        ) : state.status === "success" ? (
          <CheckCircle2 className="w-4 h-4 text-[var(--status-healthy)] shrink-0" aria-hidden="true" />
        ) : (
          <AlertCircle className="w-4 h-4 text-[var(--status-danger)] shrink-0" aria-hidden="true" />
        )}
        <div className="min-w-0">
          <p className="font-medium text-[var(--text-primary)]">
            {state.status === "confirming"
              ? `Confirm in wallet: ${state.label ?? "Transaction"}`
              : state.status === "pending"
                ? `Pending on Base Sepolia: ${state.label ?? "Transaction"}`
                : state.status === "success"
                  ? `Confirmed: ${state.label ?? "Transaction"}`
                  : `Transaction failed`}
          </p>
          {state.error ? (
            <p className="text-xs text-[var(--text-secondary)] mt-0.5 break-words">{state.error}</p>
          ) : null}
        </div>
      </div>

      <div className="flex items-center gap-2">
        {state.txHash ? (
          <a
            href={getTxExplorerUrl(state.txHash)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#3B82F6] hover:underline"
          >
            View on BaseScan
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        ) : null}
        {onReset && (state.status === "success" || state.status === "error") ? (
          <button
            type="button"
            onClick={onReset}
            className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline cursor-pointer"
          >
            Dismiss
          </button>
        ) : null}
      </div>
    </div>
  );
}
