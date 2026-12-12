"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AlertTriangle, ArrowLeft, Bot, CheckCircle2 } from "lucide-react";
import { formatUnits, parseUnits, type Address } from "viem";
import { useAccount } from "wagmi";
import { DashboardEntrance } from "@/components/motion/MotionPrimitives";
import { AnimatedMetricValue, RiseText } from "@/components/motion/TextAnimations";
import {
  Button,
  Card,
  EmptyState,
  HealthBadge,
  OracleStatusBadge,
  Skeleton,
  TxFeedbackBanner,
} from "@/components/ui/Primitives";
import { getAllowlistedAssetByAddress } from "@/config/assets";
import { BASE_SEPOLIA_CONFIG } from "@/config/contracts";
import { useContractAction } from "@/hooks/useContractAction";
import {
  useMarkets,
  useTokenAllowance,
  useUserPosition,
  useWalletTokenBalances,
} from "@/hooks/useMergedData";
import {
  buildBorrowTx,
  buildDepositCollateralTx,
  buildErc20ApproveTx,
  buildRepayTx,
  buildWithdrawCollateralTx,
} from "@/lib/contracts/transactionService";
import {
  formatBpsPercent,
  formatMultiplier,
  formatRayPercent,
  formatUsdc,
  formatWadUsd,
} from "@/lib/formatting/format";
import { MAX_UINT256, previewMaxSafeCollateralWithdraw, WAD } from "@/lib/risk/riskEngine";
import { cn } from "@/lib/utils";

type ActionTab = "repay" | "withdraw" | "addCollateral" | "borrowMore";

export default function PositionDetailPage() {
  const params = useParams<{ positionId: string }>();
  const { isConnected } = useAccount();
  const { data: markets, isLoading: marketsLoading } = useMarkets();
  const market = markets?.find(
    (m) => m.descriptor.key === params.positionId || m.descriptor.id === params.positionId
  );

  const { data: position, isLoading: posLoading } = useUserPosition(market?.descriptor.id);
  const { data: walletBalances } = useWalletTokenBalances();
  const { txState, execute, reset, busy } = useContractAction();

  const [tab, setTab] = useState<ActionTab>("repay");
  const [amountInput, setAmountInput] = useState("");
  const [selectedToken, setSelectedToken] = useState<Address | null>(null);

  const activeToken: Address | undefined =
    selectedToken ?? market?.descriptor.supportedCollateralAddresses[0];

  const { data: repayAllowance = 0n } = useTokenAllowance(
    BASE_SEPOLIA_CONFIG.contracts.usdc,
    market?.descriptor.poolAddress
  );
  const { data: addColAllowance = 0n } = useTokenAllowance(
    activeToken,
    BASE_SEPOLIA_CONFIG.contracts.collateralVault
  );

  const safeMaxWithdraw = useMemo(() => {
    if (!market || !position || !activeToken) return 0n;
    return previewMaxSafeCollateralWithdraw({
      marketType: market.descriptor.marketType,
      targetTokenAddress: activeToken,
      debtAssets: position.debtAssets,
      withdrawPaused: market.withdrawPaused,
      holdings: position.holdings.map((h) => {
        const cfg = getAllowlistedAssetByAddress(h.tokenAddress);
        const oracle = market.oracles[h.tokenAddress];
        return {
          tokenAddress: h.tokenAddress,
          rawAmount: h.rawAmount,
          tokenDecimals: cfg?.decimals ?? 18,
          price: oracle?.price ?? 0n,
          priceDecimals: oracle?.decimals ?? 8,
          oracleValid: h.oracleValid,
          assetPaused: false,
          isB20: cfg?.b20InterfaceSupport ?? true,
          priceIncludesMultiplier: oracle?.priceIncludesMultiplier ?? true,
          multiplierWad: h.multiplierWad,
          collateralFactorBps: h.collateralFactorBps,
          liquidationThresholdBps: h.liquidationThresholdBps,
          concentrationCapBps: h.concentrationCapBps,
          volatilityHaircutBps: cfg?.volatilityHaircutBps ?? 0,
        };
      }),
    });
  }, [market, position, activeToken]);

  if (marketsLoading || posLoading) {
    return (
      <div className="space-y-8" aria-busy="true">
        <div className="space-y-3">
          <Skeleton className="h-4 w-28" />
          <div className="flex items-center justify-between gap-3">
            <Skeleton className="h-9 w-64" />
            <Skeleton className="h-7 w-28 rounded-full" />
          </div>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <Card key={i} className="p-4 space-y-2">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="h-7 w-32" />
              <Skeleton className="h-3 w-24" />
            </Card>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-7 p-6 space-y-4">
            <Skeleton className="h-9 w-full rounded-xl" />
            <Skeleton className="h-12 w-full rounded-xl" />
            <Skeleton className="h-11 w-full rounded-xl" />
          </Card>
          <Card className="lg:col-span-5 p-6 space-y-3">
            <Skeleton className="h-5 w-40" />
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-10 w-full rounded-lg" />
            ))}
          </Card>
        </div>
      </div>
    );
  }

  if (!market) {
    return (
      <EmptyState
        title="Position market not found"
        description="Return to Portfolio to choose an active Base Sepolia position."
        action={
          <Link href="/app/portfolio">
            <Button size="sm">Back to Portfolio</Button>
          </Link>
        }
      />
    );
  }

  if (!isConnected) {
    return (
      <EmptyState
        title="Connect wallet to manage position"
        description="Connect your Base Sepolia wallet to inspect your position health, repay debt, or withdraw collateral."
      />
    );
  }

  const parsedUsdc = (() => {
    try {
      return amountInput.trim() ? parseUnits(amountInput.trim(), 6) : 0n;
    } catch {
      return 0n;
    }
  })();

  const parsedCol = (() => {
    try {
      return amountInput.trim() ? parseUnits(amountInput.trim(), 18) : 0n;
    } catch {
      return 0n;
    }
  })();

  const debtAssets = position?.debtAssets ?? 0n;
  const repayMaxApprovalTarget = debtAssets + 10_000_000n; // +10 mUSDC interest accrual buffer
  const repayMaxMinHeadroom = debtAssets + 1_000_000n;
  const needsPartialRepayApproval = parsedUsdc > 0n && repayAllowance < parsedUsdc;
  const hasPartialRepayApproval = parsedUsdc > 0n && repayAllowance >= parsedUsdc;
  const hasRepayMaxApproval = debtAssets > 0n && repayAllowance >= repayMaxMinHeadroom;
  const needsAddColApproval = parsedCol > 0n && addColAllowance < parsedCol;
  const hasAddColApproval = parsedCol > 0n && addColAllowance >= parsedCol;

  const activeWalletCollateralRaw = (() => {
    if (!walletBalances || !activeToken) return 0n;
    if (activeToken.toLowerCase() === BASE_SEPOLIA_CONFIG.mockMarkets.mAAPL.toLowerCase()) {
      return walletBalances.aapl.rawBalance;
    }
    if (activeToken.toLowerCase() === BASE_SEPOLIA_CONFIG.mockMarkets.mNVDA.toLowerCase()) {
      return walletBalances.nvda.rawBalance;
    }
    return 0n;
  })();

  const handleApproveRepay = async (amt: bigint) => {
    await execute(
      buildErc20ApproveTx({
        tokenAddress: BASE_SEPOLIA_CONFIG.contracts.usdc,
        spender: market.descriptor.poolAddress,
        amount: amt,
      })
    );
  };

  const handlePartialRepay = async () => {
    if (parsedUsdc <= 0n) return;
    const ok = await execute(buildRepayTx({ marketId: market.descriptor.id, assets: parsedUsdc }));
    if (ok) {
      setAmountInput("");
    }
  };

  const handleRepayMax = async () => {
    if (!hasRepayMaxApproval) {
      await handleApproveRepay(repayMaxApprovalTarget);
      return;
    }
    const ok = await execute(
      buildRepayTx({ marketId: market.descriptor.id, assets: 0n, repayMax: true })
    );
    if (ok) {
      setAmountInput("");
    }
  };

  const handleWithdrawCollateral = async () => {
    if (!activeToken || parsedCol <= 0n) return;
    const ok = await execute(
      buildWithdrawCollateralTx({
        marketId: market.descriptor.id,
        tokenAddress: activeToken,
        rawAmount: parsedCol,
      })
    );
    if (ok) setAmountInput("");
  };

  const handleApproveAddCol = async () => {
    if (!activeToken || parsedCol <= 0n) return;
    await execute(
      buildErc20ApproveTx({
        tokenAddress: activeToken,
        spender: BASE_SEPOLIA_CONFIG.contracts.collateralVault,
        amount: parsedCol,
      })
    );
  };

  const handleAddCollateral = async () => {
    if (!activeToken || parsedCol <= 0n) return;
    const ok = await execute(
      buildDepositCollateralTx({
        marketId: market.descriptor.id,
        tokenAddress: activeToken,
        rawAmount: parsedCol,
      })
    );
    if (ok) {
      setAmountInput("");
    }
  };

  const handleBorrowMore = async () => {
    if (parsedUsdc <= 0n) return;
    const ok = await execute(buildBorrowTx({ marketId: market.descriptor.id, assets: parsedUsdc }));
    if (ok) setAmountInput("");
  };

  const ltvPct = Math.min(100, (position?.currentLtvBps ?? 0) / 100);

  const liquidationSummary = (() => {
    if (!position || position.debtAssets === 0n || position.healthFactorWad === MAX_UINT256) {
      return { value: "No debt", sub: "Zero liquidation risk" };
    }
    const hfNum = Number(position.healthFactorWad) / Number(WAD);
    if (hfNum <= 0) return { value: "At risk", sub: "Repay or add collateral" };
    const dropPct = Math.max(0, (1 - 1 / hfNum) * 100);

    if (market.descriptor.marketType === "ISOLATED" && market.descriptor.isolatedCollateralAddress) {
      const oracle = market.oracles[market.descriptor.isolatedCollateralAddress];
      const sym = getAllowlistedAssetByAddress(market.descriptor.isolatedCollateralAddress)?.symbol ?? "";
      if (oracle && oracle.price > 0n) {
        const currentPrice = Number(formatUnits(oracle.price, oracle.decimals));
        const liqPrice = currentPrice / hfNum;
        return {
          value: `$${liqPrice.toFixed(2)}`,
          sub: `${sym} -${dropPct.toFixed(1)}% from $${currentPrice.toFixed(2)}`,
        };
      }
    }

    return {
      value: `-${dropPct.toFixed(1)}%`,
      sub: "Portfolio drop to liquidation",
    };
  })();

  return (
    <DashboardEntrance className="space-y-8">
      <div className="space-y-3">
        <Link
          href="/app/portfolio"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[#0047FF] pb-0.5 merged-underline-hover"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Portfolio
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <RiseText
            as="h1"
            mode="mount"
            text={`${market.descriptor.name} Position`}
            stagger={0.045}
            className="text-3xl font-bold tracking-tight"
          />
          <div className="flex flex-wrap items-center gap-3">
            {position ? <HealthBadge healthFactorWad={position.healthFactorWad} /> : null}
            <Link href={`/app/agent?market=${market.descriptor.key}`}>
              <Button size="sm" variant="secondary">
                <Bot className="w-3.5 h-3.5 text-[#0047FF]" aria-hidden="true" />
                Auto-Repay Agent
              </Button>
            </Link>
          </div>
        </div>
      </div>

      <TxFeedbackBanner state={txState} onReset={reset} />

      {/* Position Key Telemetry */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
        <Card className="p-4 space-y-1">
          <p className="text-xs text-[var(--text-muted)]">Collateral Value</p>
          <p className="text-xl font-semibold font-mono">
            <AnimatedMetricValue
              value={position ? Number(formatUnits(position.collateralValueUsdWad, 18)) : 0}
              prefix="$"
              decimals={2}
              mode="mount"
            />
          </p>
        </Card>
        <Card className="p-4 space-y-1">
          <p className="text-xs text-[var(--text-muted)]">Debt Outstanding (Incl. Accrued)</p>
          <p className="text-xl font-semibold font-mono">
            <AnimatedMetricValue
              value={position ? Number(formatUnits(position.debtAssets, 6)) : 0}
              prefix="$"
              decimals={2}
              delay={0.06}
              mode="mount"
            />
          </p>
          <p className="text-[11px] text-[var(--text-muted)]">
            {formatRayPercent(market.borrowAprRay)} Borrow APR
          </p>
        </Card>
        <Card className="p-4 space-y-1">
          <p className="text-xs text-[var(--text-muted)]">Current LTV</p>
          <p className="text-xl font-semibold font-mono">
            {position ? formatBpsPercent(position.currentLtvBps) : "0.00%"}
          </p>
          <div className="h-1.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden">
            <div className="h-full bg-[#0052FF]" style={{ width: `${ltvPct}%` }} />
          </div>
        </Card>
        <Card className="p-4 space-y-1">
          <p className="text-xs text-[var(--text-muted)]">
            {market.descriptor.marketType === "ISOLATED" ? "Liquidation Price" : "Liquidation Buffer"}
          </p>
          <p className="text-xl font-semibold font-mono text-[var(--status-warn)]">
            {liquidationSummary.value}
          </p>
          <p className="text-[11px] text-[var(--text-muted)]">{liquidationSummary.sub}</p>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Locked B20 Holdings */}
        <Card className="lg:col-span-5 p-5 space-y-4">
          <h2 className="text-sm font-semibold">Locked B20 Collateral</h2>
          <div className="space-y-3">
            {(position?.holdings ?? []).map((h) => (
              <div
                key={h.tokenAddress}
                className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-2 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold">{h.displayName}</span>
                  <OracleStatusBadge status={h.oracleStatus} />
                </div>
                <div className="grid grid-cols-2 gap-2 font-mono tabular-nums">
                  <div>
                    <span className="font-sans text-[var(--text-muted)] block">Raw / Share-Eq</span>
                    {Number(formatUnits(h.rawAmount, 18)).toFixed(4)} /{" "}
                    {Number(formatUnits(h.scaledAmount, 18)).toFixed(4)}
                  </div>
                  <div>
                    <span className="font-sans text-[var(--text-muted)] block">USD Value</span>
                    {formatWadUsd(h.usdValueWad)} ({formatMultiplier(h.multiplierWad)})
                  </div>
                </div>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Oracle updated:{" "}
                  {h.oracleUpdatedAt > 0n
                    ? new Date(Number(h.oracleUpdatedAt) * 1000).toLocaleString()
                    : "Unavailable"}
                </p>
              </div>
            ))}
          </div>
        </Card>

        {/* Right: Position Action Controls */}
        <Card className="lg:col-span-7 p-6 space-y-6">
          <div className="flex flex-wrap items-center gap-6 border-b border-[var(--border-subtle)] pb-3">
            {(
              [
                ["repay", "Repay / Close"],
                ["withdraw", "Withdraw"],
                ["addCollateral", "Add Collateral"],
                ["borrowMore", "Borrow More"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setTab(key);
                  setAmountInput("");
                }}
                className={cn(
                  "pb-1.5 text-xs font-semibold cursor-pointer transition-colors merged-underline-hover",
                  tab === key
                    ? "text-[#0047FF] merged-underline-active"
                    : "text-[var(--text-secondary)] hover:text-[#0047FF]"
                )}
              >
                {label}
              </button>
            ))}
          </div>

          {(tab === "withdraw" || tab === "addCollateral") &&
          market.descriptor.supportedCollateralAddresses.length > 1 ? (
            <div className="flex flex-wrap gap-2">
              {market.descriptor.supportedCollateralAddresses.map((addr) => {
                const cfg = getAllowlistedAssetByAddress(addr);
                const active = addr.toLowerCase() === activeToken?.toLowerCase();
                return (
                  <button
                    key={addr}
                    type="button"
                    onClick={() => {
                      setSelectedToken(addr);
                    }}
                    className={cn(
                      "px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer",
                      active
                        ? "border-[#0052FF] bg-[#0052FF] text-white"
                        : "border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
                    )}
                  >
                    {cfg?.symbol ?? addr}
                  </button>
                );
              })}
            </div>
          ) : null}

          {tab === "repay" ? (
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="flex flex-wrap justify-between gap-2 text-xs">
                  <label htmlFor="pos-repay" className="text-[var(--text-secondary)]">
                    Partial Repay Amount (mUSDC)
                  </label>
                  <span className="font-mono text-[var(--text-muted)] tabular-nums">
                    Debt: {position ? formatUsdc(position.debtAssets) : "$0.00"} · Wallet:{" "}
                    {walletBalances ? formatUsdc(walletBalances.usdcBalance) : "--"}
                  </span>
                </div>
                <div className="flex gap-2">
                  <input
                    id="pos-repay"
                    type="number"
                    min="0"
                    step="any"
                    placeholder="0.00"
                    value={amountInput}
                    onChange={(e) => {
                      setAmountInput(e.target.value);
                    }}
                    className="flex-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-strong)] px-3.5 py-2.5 text-sm font-mono"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={
                      debtAssets <= 0n || !walletBalances || walletBalances.usdcBalance <= 0n
                    }
                    onClick={() => {
                      if (!walletBalances) return;
                      const cap =
                        debtAssets < walletBalances.usdcBalance
                          ? debtAssets
                          : walletBalances.usdcBalance;
                      setAmountInput(formatUnits(cap, 6));
                    }}
                  >
                    Max
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <Button
                  variant="secondary"
                  disabled={
                    busy ||
                    !position ||
                    debtAssets === 0n ||
                    parsedUsdc <= 0n ||
                    hasPartialRepayApproval
                  }
                  onClick={() => handleApproveRepay(parsedUsdc)}
                >
                  {hasPartialRepayApproval ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-[var(--status-healthy)]" />
                      USDC Approved
                    </>
                  ) : (
                    "1. Approve USDC"
                  )}
                </Button>
                <Button
                  disabled={
                    busy ||
                    parsedUsdc <= 0n ||
                    !position ||
                    debtAssets === 0n ||
                    needsPartialRepayApproval
                  }
                  onClick={handlePartialRepay}
                >
                  2. Partial Repay
                </Button>
              </div>

              <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
                <p className="text-xs text-[var(--text-secondary)]">
                  <strong>Repay Max / Close Loan</strong> settles exact accrued debt at block
                  execution time (zero dust) so 100% of remaining collateral becomes withdrawable.
                </p>
                <Button
                  size="lg"
                  variant="primary"
                  className="w-full"
                  disabled={busy || !position || debtAssets === 0n}
                  onClick={handleRepayMax}
                >
                  {hasRepayMaxApproval
                    ? `Repay Max & Clear Debt (${position ? formatUsdc(position.debtAssets) : "$0.00"})`
                    : `Approve USDC for Repay Max (${formatUsdc(debtAssets)} + accrual buffer)`}
                </Button>
              </div>
            </div>
          ) : null}

          {tab === "withdraw" ? (
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <label htmlFor="pos-wd" className="text-[var(--text-secondary)]">
                    Withdraw Collateral ({activeToken ? getAllowlistedAssetByAddress(activeToken)?.symbol : ""})
                  </label>
                  <span className="font-mono text-[var(--text-muted)]">
                    Safe Max: {Number(formatUnits(safeMaxWithdraw, 18)).toFixed(4)}
                  </span>
                </div>
                <div className="flex gap-2">
                  <input
                    id="pos-wd"
                    type="number"
                    min="0"
                    step="any"
                    placeholder="0.00"
                    value={amountInput}
                    onChange={(e) => setAmountInput(e.target.value)}
                    className="flex-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-strong)] px-3.5 py-2.5 text-sm font-mono"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={safeMaxWithdraw <= 0n}
                    onClick={() => setAmountInput(formatUnits(safeMaxWithdraw, 18))}
                  >
                    Max
                  </Button>
                </div>
              </div>
              {parsedCol > safeMaxWithdraw ? (
                <p className="text-xs text-[var(--status-warn)] flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Amount exceeds safe withdrawable limit while debt remains open.
                </p>
              ) : null}
              <Button
                size="lg"
                className="w-full"
                disabled={busy || parsedCol <= 0n || parsedCol > safeMaxWithdraw}
                onClick={handleWithdrawCollateral}
              >
                Withdraw Collateral
              </Button>
            </div>
          ) : null}

          {tab === "addCollateral" ? (
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <label htmlFor="pos-add" className="text-[var(--text-secondary)]">
                    Add Collateral Amount ({activeToken ? getAllowlistedAssetByAddress(activeToken)?.symbol : ""})
                  </label>
                  <span className="font-mono text-[var(--text-muted)] tabular-nums">
                    Wallet: {Number(formatUnits(activeWalletCollateralRaw, 18)).toFixed(4)}
                  </span>
                </div>
                <div className="flex gap-2">
                  <input
                    id="pos-add"
                    type="number"
                    min="0"
                    step="any"
                    placeholder="0.00"
                    value={amountInput}
                    onChange={(e) => {
                      setAmountInput(e.target.value);
                    }}
                    className="flex-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-strong)] px-3.5 py-2.5 text-sm font-mono"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={activeWalletCollateralRaw <= 0n}
                    onClick={() => setAmountInput(formatUnits(activeWalletCollateralRaw, 18))}
                  >
                    Max
                  </Button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <Button
                  variant="secondary"
                  disabled={
                    busy ||
                    parsedCol <= 0n ||
                    parsedCol > activeWalletCollateralRaw ||
                    hasAddColApproval
                  }
                  onClick={handleApproveAddCol}
                >
                  {hasAddColApproval ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-[var(--status-healthy)]" />
                      Approved
                    </>
                  ) : (
                    "1. Approve"
                  )}
                </Button>
                <Button
                  disabled={
                    busy ||
                    parsedCol <= 0n ||
                    parsedCol > activeWalletCollateralRaw ||
                    needsAddColApproval
                  }
                  onClick={handleAddCollateral}
                >
                  2. Add Collateral
                </Button>
              </div>
            </div>
          ) : null}

          {tab === "borrowMore" ? (
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <label htmlFor="pos-bm" className="text-[var(--text-secondary)]">
                    Additional Borrow (mUSDC)
                  </label>
                  <span className="font-mono text-[var(--text-muted)]">
                    Max: {position ? formatUsdc(position.maxBorrowAssets) : "$0.00"}
                  </span>
                </div>
                <div className="flex gap-2">
                  <input
                    id="pos-bm"
                    type="number"
                    min="0"
                    step="any"
                    placeholder="0.00"
                    value={amountInput}
                    onChange={(e) => setAmountInput(e.target.value)}
                    className="flex-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-strong)] px-3.5 py-2.5 text-sm font-mono"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={!position || position.maxBorrowAssets <= 0n}
                    onClick={() => {
                      if (position) {
                        setAmountInput(formatUnits((position.maxBorrowAssets * 80n) / 100n, 6));
                      }
                    }}
                  >
                    80% Safe
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={!position || position.maxBorrowAssets <= 0n}
                    onClick={() => {
                      if (position) {
                        setAmountInput(formatUnits(position.maxBorrowAssets, 6));
                      }
                    }}
                  >
                    Max
                  </Button>
                </div>
              </div>
              <Button
                size="lg"
                className="w-full"
                disabled={
                  busy ||
                  parsedUsdc <= 0n ||
                  parsedUsdc > (position?.maxBorrowAssets ?? 0n) ||
                  !position?.oracleValid
                }
                onClick={handleBorrowMore}
              >
                Confirm Additional Borrow
              </Button>
            </div>
          ) : null}
        </Card>
      </div>
    </DashboardEntrance>
  );
}
