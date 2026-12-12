"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  Bot,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Lock,
  Play,
  Radio,
  RefreshCw,
  Send,
  Shield,
  ShieldCheck,
  Sliders,
  Sparkles,
  Wallet,
  Zap,
} from "lucide-react";
import type { KeeperRunSummary } from "@/lib/agent/keeperRunner";
import { formatUnits, isAddress, parseUnits, type Address, type Hex } from "viem";
import { useAccount } from "wagmi";
import { DashboardEntrance } from "@/components/motion/MotionPrimitives";
import { AnimatedMetricValue, RiseText, WriteInText } from "@/components/motion/TextAnimations";
import {
  Button,
  Card,
  EmptyState,
  HealthBadge,
  InfoTooltip,
  Skeleton,
  SkeletonReveal,
  TxFeedbackBanner,
} from "@/components/ui/Primitives";
import { getAddressExplorerUrl } from "@/config/chains";
import { BASE_SEPOLIA_CONFIG } from "@/config/contracts";
import { BASE_SEPOLIA_MARKETS } from "@/config/markets";
import { useContractAction } from "@/hooks/useContractAction";
import {
  useAgentState,
  useRefreshProtocol,
  useUserPositions,
} from "@/hooks/useMergedData";
import {
  planRepayAgentCommand,
  type AgentPlannedAction,
} from "@/lib/agent/repayAgentPlanner";
import {
  buildAgentAutoRepayTx,
  buildAgentDisablePolicyTx,
  buildAgentRepayNowTx,
  buildAgentRepayToTargetHFTx,
  buildAgentSetDelegateTx,
  buildAgentSetPolicyTx,
  buildErc20ApproveTx,
} from "@/lib/contracts/transactionService";
import { formatHealthFactor, formatUsdc } from "@/lib/formatting/format";
import { cn, getMascotForTokenAddress, shortenAddress } from "@/lib/utils";

const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000" as const;

const QUICK_COMMANDS = [
  "Check my loan health",
  "Repay 25% of my debt",
  "Restore HF to 2.2",
  "Repay all my debt",
  "Guard AAPL below 1.4 targeting 2.0",
] as const;

interface ConsoleMessage {
  id: string;
  role: "user" | "agent";
  text: string;
  plan?: AgentPlannedAction;
}

function guardStatusLabel(code: number, enabled: boolean): { text: string; tone: "healthy" | "warn" | "muted" } {
  if (!enabled) return { text: "Guard Inactive", tone: "muted" };
  switch (code) {
    case 0:
      return { text: "Trigger Ready", tone: "warn" };
    case 2:
      return { text: "Armed · No Debt", tone: "healthy" };
    case 3:
      return { text: "Armed · Watching", tone: "healthy" };
    case 4:
      return { text: "Cooldown Active", tone: "muted" };
    case 5:
      return { text: "Needs USDC / Cap", tone: "warn" };
    case 6:
      return { text: "Oracle Paused", tone: "warn" };
    default:
      return { text: "Guard Inactive", tone: "muted" };
  }
}

function AgentWorkspaceInner() {
  const searchParams = useSearchParams();
  const initialMarketKey = searchParams.get("market") ?? BASE_SEPOLIA_MARKETS[0]!.key;

  const { address, isConnected } = useAccount();
  const { data: positions, isLoading: posLoading } = useUserPositions();
  const { data: agentState, isLoading: agentLoading } = useAgentState();
  const refreshAll = useRefreshProtocol();
  const { txState, execute, reset, busy } = useContractAction();

  // Policy Editor state
  const [selectedMarketKey, setSelectedMarketKey] = useState(initialMarketKey);
  const selectedMarket = useMemo(
    () => BASE_SEPOLIA_MARKETS.find((m) => m.key === selectedMarketKey) ?? BASE_SEPOLIA_MARKETS[0]!,
    [selectedMarketKey]
  );

  const [triggerHf, setTriggerHf] = useState(1.4);
  const [targetHf, setTargetHf] = useState(2.0);
  const [repayFullOnTrigger, setRepayFullOnTrigger] = useState(false);
  const [maxRepayInput, setMaxRepayInput] = useState("5000");
  const [cooldownSec, setCooldownSec] = useState(60);

  // Allowance & Delegate controls
  const [capInput, setCapInput] = useState("10000");
  const [delegateInput, setDelegateInput] = useState("");

  // Permissionless Guard Scanner (watch self or any borrower address)
  const [watchAddressInput, setWatchAddressInput] = useState("");
  const watchedBorrower = useMemo<Address | undefined>(() => {
    const trimmed = watchAddressInput.trim();
    if (trimmed && isAddress(trimmed)) return trimmed as Address;
    return address;
  }, [watchAddressInput, address]);
  const { data: watchedAgentState, isLoading: watchLoading } = useAgentState(watchedBorrower);

  // Autonomous Backend Keeper Runner state
  const [autoPilotOn, setAutoPilotOn] = useState(false);
  const [keeperRunning, setKeeperRunning] = useState(false);
  const [keeperError, setKeeperError] = useState<string | null>(null);
  const [lastKeeperRun, setLastKeeperRun] = useState<KeeperRunSummary | null>(null);

  const { data: keeperStatus, refetch: refetchKeeperStatus } = useQuery<KeeperRunSummary>({
    queryKey: ["merged", "keeper-status", watchedBorrower],
    queryFn: async () => {
      const qs = watchedBorrower ? `?borrower=${watchedBorrower}` : "";
      const res = await fetch(`/api/agent/keeper${qs}`);
      if (!res.ok) throw new Error("Unable to read autonomous keeper status");
      return (await res.json()) as KeeperRunSummary;
    },
    refetchInterval: 30_000,
  });

  const triggerAutonomousKeeper = useCallback(async () => {
    setKeeperRunning(true);
    setKeeperError(null);
    try {
      const res = await fetch("/api/agent/keeper", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ borrower: watchedBorrower }),
      });
      const json = (await res.json()) as KeeperRunSummary & { error?: string };
      if (!res.ok) {
        setKeeperError(json.error ?? "Autonomous keeper cycle failed.");
        return;
      }
      setLastKeeperRun(json);
      if (json.executions.some((e) => e.status === "executed")) {
        await refreshAll();
      }
      await refetchKeeperStatus();
    } catch (err) {
      setKeeperError(err instanceof Error ? err.message : "Autonomous keeper request failed.");
    } finally {
      setKeeperRunning(false);
    }
  }, [watchedBorrower, refreshAll, refetchKeeperStatus]);

  useEffect(() => {
    if (!autoPilotOn) return;
    void triggerAutonomousKeeper();
    const id = window.setInterval(() => {
      void triggerAutonomousKeeper();
    }, 30_000);
    return () => window.clearInterval(id);
  }, [autoPilotOn, triggerAutonomousKeeper]);

  // Interactive Command Console
  const [commandInput, setCommandInput] = useState("");
  const [messages, setMessages] = useState<ConsoleMessage[]>([
    {
      id: "welcome",
      role: "agent",
      text: 'Tell me when or how you want to repay. Try "Check my loan health", "Repay $500 on AAPL", "Restore HF to 2.2", or "Guard AAPL below 1.4 targeting 2.0".',
    },
  ]);

  const summaryStats = useMemo(() => {
    const policies = agentState?.policies ?? [];
    const activeGuards = policies.filter((p) => p.enabled).length;
    const totalRepaid = policies.reduce((acc, p) => acc + p.totalRepaidByAgent, 0n);
    const totalExecutions = policies.reduce((acc, p) => acc + p.executionCount, 0n);
    return {
      activeGuards,
      allowanceUsdc: agentState?.usdcAllowanceToAgent ?? 0n,
      walletUsdc: agentState?.usdcWalletBalance ?? 0n,
      totalRepaid,
      totalExecutions,
    };
  }, [agentState]);

  const selectedPolicy = useMemo(
    () => agentState?.policies.find((p) => p.marketId === selectedMarket.id),
    [agentState, selectedMarket.id]
  );

  const selectedPosition = useMemo(
    () => positions?.find((p) => p.marketId === selectedMarket.id),
    [positions, selectedMarket.id]
  );

  const parsedCapUsdc = useMemo(() => {
    try {
      return capInput.trim() ? parseUnits(capInput.trim(), 6) : 0n;
    } catch {
      return 0n;
    }
  }, [capInput]);

  const parsedMaxRepayUsdc = useMemo(() => {
    try {
      return maxRepayInput.trim() ? parseUnits(maxRepayInput.trim(), 6) : 0n;
    } catch {
      return 0n;
    }
  }, [maxRepayInput]);

  const handleSubmitCommand = (promptText: string) => {
    const clean = promptText.trim();
    if (!clean) return;

    const plan = planRepayAgentCommand({
      prompt: clean,
      positions: positions ?? [],
      walletUsdcBalance: summaryStats.walletUsdc,
      agentAllowance: summaryStats.allowanceUsdc,
      preferredMarketId: selectedMarket.id,
    });

    const userMsg: ConsoleMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: clean,
    };
    const agentMsg: ConsoleMessage = {
      id: `a-${Date.now() + 1}`,
      role: "agent",
      text: plan.summary,
      plan,
    };

    setMessages((prev) => [...prev.slice(-8), userMsg, agentMsg]);
    setCommandInput("");
  };

  const handleApproveAgent = async (amount: bigint) => {
    await execute(
      buildErc20ApproveTx({
        tokenAddress: BASE_SEPOLIA_CONFIG.contracts.usdc,
        spender: BASE_SEPOLIA_CONFIG.contracts.repayAgent,
        amount,
      })
    );
  };

  const handleExecutePlan = async (plan: AgentPlannedAction) => {
    if (!address) return;
    if (plan.kind === "REPAY_AMOUNT") {
      await execute(
        buildAgentRepayNowTx({
          marketId: plan.marketId,
          borrower: address,
          assets: plan.amountUsdc,
          repayAll: plan.repayAll,
        })
      );
      return;
    }
    if (plan.kind === "REPAY_TARGET_HF") {
      await execute(
        buildAgentRepayToTargetHFTx({
          marketId: plan.marketId,
          borrower: address,
          targetHealthFactorWad: plan.targetHealthFactorWad,
        })
      );
      return;
    }
    if (plan.kind === "SET_GUARD") {
      await execute(
        buildAgentSetPolicyTx({
          marketId: plan.marketId,
          enabled: true,
          triggerHealthFactorWad: plan.triggerHealthFactorWad,
          targetHealthFactorWad: plan.targetHealthFactorWad,
          maxRepayPerTx: plan.maxRepayPerTx,
          cooldownSeconds: plan.cooldownSeconds,
          repayFullOnTrigger: plan.repayFullOnTrigger,
        })
      );
      return;
    }
    if (plan.kind === "DISABLE_GUARD") {
      await execute(buildAgentDisablePolicyTx({ marketId: plan.marketId }));
    }
  };

  const handleSavePolicy = async () => {
    const safeTarget = repayFullOnTrigger
      ? Math.max(targetHf, triggerHf + 0.1)
      : Math.max(targetHf, triggerHf + 0.1);
    const triggerWad = BigInt(Math.round(triggerHf * 1000)) * 10n ** 15n;
    const targetWad = BigInt(Math.round(safeTarget * 1000)) * 10n ** 15n;

    await execute(
      buildAgentSetPolicyTx({
        marketId: selectedMarket.id,
        enabled: true,
        triggerHealthFactorWad: triggerWad,
        targetHealthFactorWad: targetWad,
        maxRepayPerTx: parsedMaxRepayUsdc,
        cooldownSeconds: BigInt(cooldownSec),
        repayFullOnTrigger,
      })
    );
  };

  const handleRunAutoRepay = async (marketId: Hex, borrower: Address) => {
    await execute(buildAgentAutoRepayTx({ marketId, borrower }));
  };

  return (
    <DashboardEntrance className="space-y-9">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight inline-flex items-center gap-2.5">
            <Bot className="w-7 h-7 text-[#0047FF]" aria-hidden="true" />
            <RiseText as="span" mode="mount" text="Merged Repay Agent" stagger={0.05} />
          </h1>
          <WriteInText
            as="p"
            mode="mount"
            delay={0.1}
            granularity="word"
            stepDelay={0.02}
            text="Non-custodial onchain loan guardian. Repay any amount or restore your Health Factor whenever you want, or arm 24/7 automatic protection."
            className="text-sm text-[var(--text-secondary)] max-w-2xl"
          />
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <Button size="sm" variant="secondary" onClick={() => refreshAll()}>
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            Refresh
          </Button>
          <a
            href={getAddressExplorerUrl(BASE_SEPOLIA_CONFIG.contracts.repayAgent)}
            target="_blank"
            rel="noreferrer"
          >
            <Button size="sm" variant="secondary">
              Agent Contract
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </Button>
          </a>
        </div>
      </div>

      {/* Base Blue Live Agent Telemetry Banner */}
      <div className="merged-blue-band rounded-3xl p-6 sm:p-7 shadow-[0_18px_40px_-16px_rgba(0,71,255,0.45)]">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-0 lg:divide-x lg:divide-white/20 tabular-nums">
          <div className="lg:pr-6 space-y-1.5">
            <div className="text-xs text-white/75 inline-flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Active Auto-Guards</span>
              <InfoTooltip
                tone="onBlue"
                label="Active Auto-Guards"
                content="Number of lending markets where your automatic Health Factor repayment policy is currently armed onchain."
              />
            </div>
            <SkeletonReveal
              isLoading={isConnected && agentLoading}
              skeleton={<Skeleton variant="onBlue" className="h-8 w-20 mt-1" />}
            >
              <p className="text-2xl sm:text-3xl font-bold font-mono text-white">
                <AnimatedMetricValue
                  value={summaryStats.activeGuards}
                  suffix={` / ${BASE_SEPOLIA_MARKETS.length}`}
                  mode="mount"
                />
              </p>
            </SkeletonReveal>
            <p className="text-[11px] text-white/70">24/7 non-custodial watch</p>
          </div>

          <div className="lg:px-6 space-y-1.5">
            <div className="text-xs text-white/75 inline-flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Agent Spending Cap</span>
              <InfoTooltip
                tone="onBlue"
                label="Agent Spending Cap"
                content="Maximum mUSDC allowance you granted to the Repay Agent. Funds stay in your wallet until a repayment executes, and you can revoke anytime."
              />
            </div>
            <SkeletonReveal
              isLoading={isConnected && agentLoading}
              skeleton={<Skeleton variant="onBlue" className="h-8 w-32 mt-1" />}
            >
              <p className="text-2xl sm:text-3xl font-bold font-mono text-white">
                <AnimatedMetricValue
                  value={Number(formatUnits(summaryStats.allowanceUsdc, 6))}
                  prefix="$"
                  decimals={2}
                  delay={0.08}
                  mode="mount"
                />
              </p>
            </SkeletonReveal>
            <p className="text-[11px] text-white/70">
              Wallet mUSDC: {formatUsdc(summaryStats.walletUsdc)}
            </p>
          </div>

          <div className="lg:px-6 space-y-1.5">
            <div className="text-xs text-white/75 inline-flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Total Repaid by Agent</span>
              <InfoTooltip
                tone="onBlue"
                label="Total Repaid by Agent"
                content="Cumulative USDC repaid across all manual and automatic executions routed through your Repay Agent."
              />
            </div>
            <SkeletonReveal
              isLoading={isConnected && agentLoading}
              skeleton={<Skeleton variant="onBlue" className="h-8 w-28 mt-1" />}
            >
              <p className="text-2xl sm:text-3xl font-bold font-mono text-white">
                <AnimatedMetricValue
                  value={Number(formatUnits(summaryStats.totalRepaid, 6))}
                  prefix="$"
                  decimals={2}
                  delay={0.14}
                  mode="mount"
                />
              </p>
            </SkeletonReveal>
            <p className="text-[11px] text-white/70">Zero custody · Zero agent fee</p>
          </div>

          <div className="lg:pl-6 space-y-1.5">
            <div className="text-xs text-white/75 inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Agent Executions</span>
            </div>
            <SkeletonReveal
              isLoading={isConnected && agentLoading}
              skeleton={<Skeleton variant="onBlue" className="h-8 w-16 mt-1" />}
            >
              <p className="text-2xl sm:text-3xl font-bold font-mono text-white">
                <AnimatedMetricValue
                  value={Number(summaryStats.totalExecutions)}
                  delay={0.2}
                  mode="mount"
                />
              </p>
            </SkeletonReveal>
            <p className="text-[11px] text-white/70">Onchain repayments completed</p>
          </div>
        </div>
      </div>

      <TxFeedbackBanner state={txState} onReset={reset} />

      {!isConnected ? (
        <EmptyState
          title="Connect your wallet to activate the Repay Agent"
          description="Use the Repay Agent to repay any loan by command, restore your Health Factor in one click, or arm 24/7 automatic protection without ever giving up custody of your funds."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT: Natural-Language Repay Console + Spending Cap */}
          <div className="lg:col-span-7 space-y-6">
            <Card className="p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <h2 className="text-base font-bold inline-flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#0047FF]" aria-hidden="true" />
                    Repay Whenever Console
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Type what you want in plain English. The agent reads your live Base Sepolia
                    positions and builds an exact onchain transaction.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--status-healthy)]">
                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  Live Onchain
                </span>
              </div>

              {/* Quick Command Chips */}
              <div className="flex flex-wrap gap-2">
                {QUICK_COMMANDS.map((cmd) => (
                  <button
                    key={cmd}
                    type="button"
                    onClick={() => handleSubmitCommand(cmd)}
                    className="px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--brand-blue-tint)] hover:text-[#0047FF] border border-[var(--border-subtle)] text-xs font-medium transition-colors cursor-pointer"
                  >
                    {cmd}
                  </button>
                ))}
              </div>

              {/* Conversation Thread */}
              <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                {messages.map((msg) => {
                  const plan = msg.plan;
                  const needsApproval =
                    plan &&
                    ((plan.kind === "REPAY_AMOUNT" &&
                      summaryStats.allowanceUsdc <
                        (plan.repayAll ? plan.amountUsdc + 1_000_000n : plan.amountUsdc)) ||
                      (plan.kind === "REPAY_TARGET_HF" &&
                        summaryStats.allowanceUsdc < plan.estimatedRepayUsdc + 1_000_000n));
                  const approvalNeededAmount =
                    plan?.kind === "REPAY_AMOUNT"
                      ? plan.amountUsdc + 5_000_000n
                      : plan?.kind === "REPAY_TARGET_HF"
                        ? plan.estimatedRepayUsdc + 5_000_000n
                        : 5_000_000_000n;

                  return (
                    <div
                      key={msg.id}
                      className={cn(
                        "rounded-2xl p-4 text-xs sm:text-sm space-y-2.5",
                        msg.role === "user"
                          ? "bg-[#0047FF] text-white ml-8 sm:ml-14"
                          : "bg-[var(--bg-elevated)] border border-[var(--border-subtle)] mr-4 sm:mr-10"
                      )}
                    >
                      <div className="flex items-center gap-2 text-[11px] font-semibold opacity-75">
                        {msg.role === "agent" ? (
                          <>
                            <Bot className="w-3.5 h-3.5 text-[#0047FF]" aria-hidden="true" />
                            <span>Merged Repay Agent</span>
                          </>
                        ) : (
                          <span>You</span>
                        )}
                      </div>
                      <p className="font-medium leading-relaxed">{msg.text}</p>

                      {plan?.details && plan.details.length > 0 ? (
                        <ul className="space-y-1 text-xs text-[var(--text-secondary)]">
                          {plan.details.map((line, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#0047FF] shrink-0 mt-0.5" />
                              <span>{line}</span>
                            </li>
                          ))}
                        </ul>
                      ) : null}

                      {plan && plan.kind !== "STATUS" ? (
                        <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-[var(--border-subtle)]">
                          {needsApproval ? (
                            <Button
                              size="sm"
                              disabled={busy}
                              onClick={() => handleApproveAgent(approvalNeededAmount)}
                            >
                              1. Approve Agent ({formatUsdc(approvalNeededAmount)})
                            </Button>
                          ) : null}
                          <Button
                            size="sm"
                            variant={needsApproval ? "secondary" : "primary"}
                            disabled={busy || Boolean(needsApproval)}
                            onClick={() => handleExecutePlan(plan)}
                          >
                            <Play className="w-3.5 h-3.5" aria-hidden="true" />
                            {plan.kind === "SET_GUARD"
                              ? "Arm Auto-Repay Guard"
                              : plan.kind === "DISABLE_GUARD"
                                ? "Disable Guard"
                                : "Execute Repay Onchain"}
                          </Button>
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>

              {/* Command Input Bar */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSubmitCommand(commandInput);
                }}
                className="flex gap-2.5"
              >
                <input
                  type="text"
                  value={commandInput}
                  onChange={(e) => setCommandInput(e.target.value)}
                  placeholder='e.g. "Repay $500 on AAPL" or "Restore HF to 2.2"'
                  className="flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-4 py-2.5 text-xs sm:text-sm"
                />
                <Button type="submit" size="md" disabled={!commandInput.trim()}>
                  <Send className="w-3.5 h-3.5" aria-hidden="true" />
                  Plan
                </Button>
              </form>
            </Card>

            {/* Non-Custodial Spending Cap & Optional Delegate */}
            <Card className="p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <h2 className="text-base font-bold inline-flex items-center gap-2">
                    <Wallet className="w-4 h-4 text-[#0047FF]" aria-hidden="true" />
                    Non-Custodial Agent Spending Cap
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Your mUSDC never leaves your wallet until a repayment executes. Set a cap or
                    revoke anytime.
                  </p>
                </div>
                <span className="font-mono text-xs font-semibold text-[#0047FF]">
                  Current Cap: {formatUsdc(summaryStats.allowanceUsdc)}
                </span>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={capInput}
                  onChange={(e) => setCapInput(e.target.value)}
                  placeholder="10000"
                  className="flex-1 min-w-[140px] rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm font-mono tabular-nums"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  disabled={summaryStats.walletUsdc <= 0n}
                  onClick={() => setCapInput(formatUnits(summaryStats.walletUsdc, 6))}
                >
                  Max
                </Button>
                <Button
                  type="button"
                  size="md"
                  disabled={busy || parsedCapUsdc <= 0n}
                  onClick={() => handleApproveAgent(parsedCapUsdc)}
                >
                  Approve Cap
                </Button>
                {summaryStats.allowanceUsdc > 0n ? (
                  <Button
                    type="button"
                    size="md"
                    variant="secondary"
                    disabled={busy}
                    onClick={() => handleApproveAgent(0n)}
                  >
                    Revoke
                  </Button>
                ) : null}
              </div>

              {/* Optional External Delegate */}
              <div className="pt-4 border-t border-[var(--border-subtle)] space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[var(--text-primary)]">
                    Optional Authorized Bot Delegate
                  </span>
                  <span className="font-mono text-[var(--text-muted)]">
                    {agentState && agentState.authorizedDelegate !== ZERO_ADDRESS
                      ? shortenAddress(agentState.authorizedDelegate, 6)
                      : "None (Self + Auto-Guard only)"}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  <input
                    type="text"
                    value={delegateInput}
                    onChange={(e) => setDelegateInput(e.target.value)}
                    placeholder="0x... optional AI bot or automation wallet"
                    className="flex-1 min-w-[200px] rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-mono"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={busy || !isAddress(delegateInput.trim())}
                    onClick={() =>
                      execute(
                        buildAgentSetDelegateTx({
                          delegate: delegateInput.trim() as Address,
                        })
                      )
                    }
                  >
                    Set Delegate
                  </Button>
                  {agentState && agentState.authorizedDelegate !== ZERO_ADDRESS ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={busy}
                      onClick={() => execute(buildAgentSetDelegateTx({ delegate: ZERO_ADDRESS }))}
                    >
                      Clear
                    </Button>
                  ) : null}
                </div>
              </div>
            </Card>
          </div>

          {/* RIGHT: 24/7 Auto-Repay Guard Policy Builder */}
          <div className="lg:col-span-5 space-y-6">
            <Card className="p-6 space-y-5">
              <div className="space-y-1">
                <h2 className="text-base font-bold inline-flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-[#0047FF]" aria-hidden="true" />
                  24/7 Auto-Repay Guard Policy
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Automatically protect your stock collateral before liquidation if prices move
                  against you.
                </p>
              </div>

              {/* Market Selector */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {BASE_SEPOLIA_MARKETS.map((m) => {
                  const active = m.key === selectedMarket.key;
                  const shortLabel = m.key.includes("aapl")
                    ? "mAAPL"
                    : m.key.includes("nvda")
                      ? "mNVDA"
                      : m.key.includes("msft")
                        ? "mMSFT"
                        : m.key.includes("amzn")
                          ? "mAMZN"
                          : m.key.includes("tsla")
                            ? "mTSLA"
                            : m.key.includes("googl")
                              ? "mGOOGL"
                              : "Portfolio";
                  return (
                    <button
                      key={m.key}
                      type="button"
                      onClick={() => setSelectedMarketKey(m.key)}
                      className={cn(
                        "p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer",
                        active
                          ? "border-[#0047FF] bg-[var(--brand-blue-tint)] text-[#0047FF]"
                          : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
                      )}
                    >
                      <img
                        src={getMascotForTokenAddress(m.isolatedCollateralAddress)}
                        alt={shortLabel}
                        width={22}
                        height={22}
                        className="w-5 h-5 object-contain"
                      />
                      <span>{shortLabel}</span>
                    </button>
                  );
                })}
              </div>

              {/* Live Selected Position Strip */}
              <SkeletonReveal
                isLoading={posLoading}
                skeleton={<Skeleton className="h-16 w-full rounded-xl" />}
              >
                <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="text-[var(--text-muted)]">Current Debt ({selectedMarket.name})</p>
                    <p className="font-mono font-bold text-sm mt-0.5">
                      {selectedPosition ? formatUsdc(selectedPosition.debtAssets) : "$0.00"}
                    </p>
                  </div>
                  {selectedPosition ? (
                    <HealthBadge healthFactorWad={selectedPosition.healthFactorWad} />
                  ) : null}
                </div>
              </SkeletonReveal>

              {/* Trigger HF Slider */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-[var(--text-secondary)] font-medium">
                    Trigger Auto-Repay When HF &lt;=
                  </span>
                  <span className="font-mono font-bold text-[#0047FF] tabular-nums">
                    {triggerHf.toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  aria-label="Trigger Health Factor"
                  min={1.15}
                  max={2.5}
                  step={0.05}
                  value={triggerHf}
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    setTriggerHf(next);
                    if (targetHf <= next + 0.1) {
                      setTargetHf(Number(Math.min(3.5, next + 0.4).toFixed(2)));
                    }
                  }}
                  className="w-full accent-[#0047FF] cursor-pointer"
                />
              </div>

              {/* Full Repay vs Target HF Toggle */}
              <label className="flex items-center gap-2.5 text-xs text-[var(--text-secondary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={repayFullOnTrigger}
                  onChange={(e) => setRepayFullOnTrigger(e.target.checked)}
                  className="accent-[#0047FF] w-4 h-4 cursor-pointer"
                />
                <span>Repay 100% of remaining debt whenever triggered</span>
              </label>

              {!repayFullOnTrigger ? (
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-[var(--text-secondary)] font-medium">
                      Restore Health Factor To
                    </span>
                    <span className="font-mono font-bold text-[var(--status-healthy)] tabular-nums">
                      {targetHf.toFixed(2)}
                    </span>
                  </div>
                  <input
                    type="range"
                    aria-label="Target Health Factor"
                    min={Number((triggerHf + 0.15).toFixed(2))}
                    max={3.5}
                    step={0.05}
                    value={Math.max(targetHf, triggerHf + 0.15)}
                    onChange={(e) => setTargetHf(Number(e.target.value))}
                    className="w-full accent-[#0047FF] cursor-pointer"
                  />
                </div>
              ) : null}

              {/* Max Repay Cap & Cooldown */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label htmlFor="agent-max-repay" className="text-[var(--text-secondary)]">
                      Max USDC / Tx
                    </label>
                    <button
                      type="button"
                      onClick={() => setMaxRepayInput(formatUnits(summaryStats.walletUsdc, 6))}
                      className="text-[11px] font-semibold text-[#0047FF] hover:underline cursor-pointer"
                    >
                      Max
                    </button>
                  </div>
                  <input
                    id="agent-max-repay"
                    type="number"
                    min="0"
                    step="any"
                    value={maxRepayInput}
                    onChange={(e) => setMaxRepayInput(e.target.value)}
                    placeholder="5000 (0 = capless)"
                    className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 font-mono tabular-nums"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="agent-cooldown" className="text-[var(--text-secondary)] block">
                    Cooldown
                  </label>
                  <select
                    id="agent-cooldown"
                    value={cooldownSec}
                    onChange={(e) => setCooldownSec(Number(e.target.value))}
                    className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2"
                  >
                    <option value={60}>1 minute</option>
                    <option value={300}>5 minutes</option>
                    <option value={3600}>1 hour</option>
                    <option value={86400}>24 hours</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button
                  type="button"
                  size="md"
                  className="flex-1"
                  disabled={busy}
                  onClick={handleSavePolicy}
                >
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  {selectedPolicy?.enabled ? "Update Auto-Guard" : "Arm Auto-Repay Guard"}
                </Button>
                {selectedPolicy?.enabled ? (
                  <Button
                    type="button"
                    size="md"
                    variant="secondary"
                    disabled={busy}
                    onClick={() =>
                      execute(buildAgentDisablePolicyTx({ marketId: selectedMarket.id }))
                    }
                  >
                    Disable
                  </Button>
                ) : null}
              </div>

              {selectedPosition && selectedPosition.debtAssets === 0n ? (
                <p className="text-[11px] text-[var(--text-muted)]">
                  You can pre-arm your Auto-Guard right now, then open a loan on{" "}
                  <Link href="/app/borrow" className="text-[#0047FF] font-semibold hover:underline">
                    Borrow
                  </Link>{" "}
                  and stay protected from block one.
                </p>
              ) : null}
            </Card>
          </div>
        </div>
      )}

      {/* Permissionless Auto-Repay Guard Monitor */}
      <Card className="p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-bold inline-flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#0047FF]" aria-hidden="true" />
              Live Guard Monitor &amp; Autonomous Runner
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Inspect active Auto-Repay Guard policies for your wallet or any borrower address.
              Anyone can execute an eligible rescue repayment once Health Factor crosses the guard
              threshold.
            </p>
          </div>
          <input
            type="text"
            value={watchAddressInput}
            onChange={(e) => setWatchAddressInput(e.target.value)}
            placeholder={address ? shortenAddress(address, 6) : "Paste borrower 0x... address"}
            className="w-full sm:w-72 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-mono"
          />
        </div>

        {/* Autonomous Backend Keeper Strip */}
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 p-4 space-y-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs">
              <Radio
                className={cn(
                  "w-4 h-4 shrink-0 mt-0.5",
                  keeperStatus?.keeperSignerConfigured
                    ? "text-[var(--status-healthy)]"
                    : "text-[var(--text-muted)]"
                )}
                aria-hidden="true"
              />
              <div className="space-y-0.5">
                <p className="font-semibold text-[var(--text-primary)]">
                  {keeperStatus?.keeperSignerConfigured
                    ? "Autonomous Keeper Active (Hands-Free Execution Ready)"
                    : "Autonomous Keeper Scanner (Read-Only Mode)"}
                </p>
                <p className="text-[var(--text-secondary)]">
                  {keeperStatus?.keeperAddress
                    ? `Gas-only keeper ${shortenAddress(keeperStatus.keeperAddress, 5)} (${keeperStatus.keeperEthBalance ?? "Base Sepolia"}) · Watching ${keeperStatus.armedPoliciesCount} armed guard${keeperStatus.armedPoliciesCount === 1 ? "" : "s"} onchain`
                    : "Scans Base Sepolia for armed Auto-Repay Guard policies and triggers rescues automatically when Health Factor crosses your trigger."}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setAutoPilotOn((v) => !v)}
                className={cn(
                  "px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer inline-flex items-center gap-1.5",
                  autoPilotOn
                    ? "border-[var(--status-healthy)] bg-[var(--status-healthy-bg)] text-[var(--status-healthy)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[#0047FF]"
                )}
              >
                <span
                  className={cn(
                    "w-2 h-2 rounded-full",
                    autoPilotOn ? "bg-[var(--status-healthy)] animate-pulse" : "bg-[var(--text-muted)]"
                  )}
                />
                {autoPilotOn ? "Auto-Pilot ON (30s)" : "Enable Auto-Pilot (30s)"}
              </button>

              <Button
                size="sm"
                disabled={keeperRunning}
                onClick={() => void triggerAutonomousKeeper()}
              >
                {keeperRunning ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Zap className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                {keeperRunning ? "Scanning…" : "Run Autonomous Cycle"}
              </Button>
            </div>
          </div>

          {keeperError ? (
            <p className="text-xs text-[var(--status-warn)]">{keeperError}</p>
          ) : null}

          {lastKeeperRun ? (
            <div className="pt-2.5 border-t border-[var(--border-subtle)] text-xs space-y-1.5">
              <p className="text-[var(--text-secondary)]">
                Last autonomous scan: checked{" "}
                <strong className="text-[var(--text-primary)]">
                  {lastKeeperRun.armedPoliciesCount}
                </strong>{" "}
                armed polic{lastKeeperRun.armedPoliciesCount === 1 ? "y" : "ies"},{" "}
                <strong className="text-[var(--text-primary)]">
                  {lastKeeperRun.eligibleCount}
                </strong>{" "}
                eligible for rescue.
              </p>
              {lastKeeperRun.executions.map((ex, i) => (
                <div
                  key={`${ex.marketId}-${ex.borrower}-${i}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--bg-surface)] px-3 py-2"
                >
                  <span>
                    <strong
                      className={
                        ex.status === "executed"
                          ? "text-[var(--status-healthy)]"
                          : "text-[var(--status-warn)]"
                      }
                    >
                      {ex.status === "executed" ? "Auto-Repaid" : ex.status.toUpperCase()}
                    </strong>{" "}
                    {ex.repaidFormatted} on {ex.marketName}
                    {ex.reason ? ` (${ex.reason})` : ""}
                  </span>
                  {ex.explorerUrl && ex.txHash ? (
                    <a
                      href={ex.explorerUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-[#0047FF] hover:underline"
                    >
                      {shortenAddress(ex.txHash, 5)}
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}
        </div>

        {!watchedBorrower ? (
          <EmptyState
            title="Enter a borrower address or connect your wallet"
            description="Paste any Base Sepolia address above to inspect live Auto-Repay Guard policies and trigger eligible repayments."
          />
        ) : (
          <SkeletonReveal
            isLoading={watchLoading}
            className="grid grid-cols-1 md:grid-cols-3 gap-4"
            skeleton={
              <>
                {[0, 1, 2].map((i) => (
                  <Card key={i} className="p-4 space-y-3">
                    <Skeleton className="h-5 w-40" />
                    <Skeleton className="h-12 w-full rounded-xl" />
                    <Skeleton className="h-9 w-full rounded-xl" />
                  </Card>
                ))}
              </>
            }
          >
            {(watchedAgentState?.policies ?? []).map((p) => {
              const status = guardStatusLabel(p.preview.statusCode, p.enabled);
              return (
                <div
                  key={p.marketId}
                  className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-4 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold truncate">{p.marketName}</p>
                      <span
                        className={cn(
                          "text-[11px] font-semibold px-2.5 py-0.5 rounded-lg whitespace-nowrap shrink-0",
                          status.tone === "healthy"
                            ? "bg-[var(--status-healthy-bg)] text-[var(--status-healthy)]"
                            : status.tone === "warn"
                              ? "bg-[var(--status-warn-bg)] text-[var(--status-warn)]"
                              : "bg-[var(--bg-surface)] text-[var(--text-muted)]"
                        )}
                      >
                        {status.text}
                      </span>
                    </div>

                    <dl className="grid grid-cols-2 gap-2 text-xs font-mono tabular-nums">
                      <div className="p-2.5 rounded-xl bg-[var(--bg-surface)]">
                        <dt className="font-sans text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                          Trigger / Target
                        </dt>
                        <dd className="font-semibold mt-0.5">
                          {p.enabled
                            ? `${formatHealthFactor(p.triggerHealthFactorWad)} -> ${
                                p.repayFullOnTrigger
                                  ? "Full"
                                  : formatHealthFactor(p.targetHealthFactorWad)
                              }`
                            : "Off"}
                        </dd>
                      </div>
                      <div className="p-2.5 rounded-xl bg-[var(--bg-surface)]">
                        <dt className="font-sans text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                          Agent Repaid
                        </dt>
                        <dd className="font-semibold mt-0.5">
                          {formatUsdc(p.totalRepaidByAgent)}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <Button
                    size="sm"
                    variant={p.preview.eligible ? "primary" : "secondary"}
                    className="w-full"
                    disabled={!isConnected || busy || !p.preview.eligible}
                    onClick={() => handleRunAutoRepay(p.marketId, watchedBorrower)}
                  >
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                    {p.preview.eligible
                      ? `Rescue (${formatUsdc(p.preview.recommendedRepayAssets)})`
                      : "Watching Position"}
                  </Button>
                </div>
              );
            })}
          </SkeletonReveal>
        )}
      </Card>
    </DashboardEntrance>
  );
}

export default function AgentPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-8" aria-busy="true">
          <div className="space-y-2">
            <Skeleton className="h-9 w-56" />
            <Skeleton className="h-4 w-96 max-w-full" />
          </div>
          <Skeleton className="h-32 w-full rounded-3xl" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <Skeleton className="lg:col-span-7 h-96 rounded-2xl" />
            <Skeleton className="lg:col-span-5 h-96 rounded-2xl" />
          </div>
        </div>
      }
    >
      <AgentWorkspaceInner />
    </Suspense>
  );
}
