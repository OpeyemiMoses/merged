"use client";

import React, { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  CheckCircle2,
  Coins,
  Droplets,
  Layers,
  Loader2,
} from "lucide-react";
import { formatUnits, parseUnits } from "viem";
import { useAccount } from "wagmi";
import { DashboardEntrance } from "@/components/motion/MotionPrimitives";
import { RiseText, WriteInText } from "@/components/motion/TextAnimations";
import {
  Button,
  Card,
  Skeleton,
  SkeletonReveal,
  TxFeedbackBanner,
} from "@/components/ui/Primitives";
import { BASE_SEPOLIA_CONFIG } from "@/config/contracts";
import { BASE_SEPOLIA_MARKETS } from "@/config/markets";
import { useContractAction } from "@/hooks/useContractAction";
import {
  useFaucetClaim,
  useMarkets,
  useSupplierPositions,
  useTokenAllowance,
  useWalletTokenBalances,
} from "@/hooks/useMergedData";
import {
  buildErc20ApproveTx,
  buildSupplyDepositTx,
  buildSupplyWithdrawTx,
} from "@/lib/contracts/transactionService";
import { formatRayPercent, formatUsdc } from "@/lib/formatting/format";
import { cn, getStockLogoForTokenAddress } from "@/lib/utils";

function SupplyFlowInner() {
  const searchParams = useSearchParams();
  const initialKey = searchParams.get("market") ?? BASE_SEPOLIA_MARKETS[0]!.key;

  const { address, isConnected } = useAccount();
  const { data: markets, isLoading: marketsLoading } = useMarkets();
  const { data: supplierPositions } = useSupplierPositions();
  const { data: walletBalances } = useWalletTokenBalances();
  const { txState, execute, reset, busy } = useContractAction();

  const [selectedKey, setSelectedKey] = useState(initialKey);
  const [mode, setMode] = useState<"deposit" | "withdraw">("deposit");
  const [amountInput, setAmountInput] = useState("");
  const faucet = useFaucetClaim();

  const market = useMemo(
    () => markets?.find((m) => m.descriptor.key === selectedKey) ?? markets?.[0],
    [markets, selectedKey]
  );

  const { data: usdcAllowance = 0n } = useTokenAllowance(
    BASE_SEPOLIA_CONFIG.contracts.usdc,
    market?.descriptor.poolAddress
  );

  const supplierPos = useMemo(
    () => supplierPositions?.find((s) => s.marketId === market?.descriptor.id),
    [supplierPositions, market]
  );

  const parsedUsdc = useMemo(() => {
    try {
      return amountInput.trim() ? parseUnits(amountInput.trim(), 6) : 0n;
    } catch {
      return 0n;
    }
  }, [amountInput]);

  const needsApproval = mode === "deposit" && parsedUsdc > 0n && usdcAllowance < parsedUsdc;
  const hasSufficientAllowance =
    mode === "deposit" && parsedUsdc > 0n && usdcAllowance >= parsedUsdc;
  const exceedsWalletUsdc =
    mode === "deposit" && Boolean(walletBalances) && parsedUsdc > (walletBalances?.usdcBalance ?? 0n);

  const handleApprove = async () => {
    if (!market || parsedUsdc <= 0n) return;
    // SupplyVault._deposit routes safeTransferFrom via LendingPool.onVaultDeposit
    await execute(
      buildErc20ApproveTx({
        tokenAddress: BASE_SEPOLIA_CONFIG.contracts.usdc,
        spender: market.descriptor.poolAddress,
        amount: parsedUsdc,
      })
    );
  };

  const handleDeposit = async () => {
    if (!market || !address || parsedUsdc <= 0n) return;
    const ok = await execute(
      buildSupplyDepositTx({
        marketId: market.descriptor.id,
        assets: parsedUsdc,
        receiver: address,
      })
    );
    if (ok) {
      setAmountInput("");
    }
  };

  const handleWithdraw = async () => {
    if (!market || !address || parsedUsdc <= 0n) return;
    const ok = await execute(
      buildSupplyWithdrawTx({
        marketId: market.descriptor.id,
        assets: parsedUsdc,
        receiver: address,
        owner: address,
      })
    );
    if (ok) setAmountInput("");
  };

  const maxWithdraw = supplierPos?.maxWithdrawableAssets ?? 0n;
  const exceedsFreeWithdraw = mode === "withdraw" && parsedUsdc > maxWithdraw;

  return (
    <DashboardEntrance className="space-y-8">
      <div className="space-y-2">
        <RiseText
          as="h1"
          mode="mount"
          text="Supply USDC"
          stagger={0.05}
          className="text-3xl font-bold tracking-tight"
        />
        <WriteInText
          as="p"
          mode="mount"
          delay={0.1}
          granularity="word"
          stepDelay={0.02}
          text="Supply USDC into isolated or unified lending vaults to earn realized borrower interest (90% supplier / 10% protocol reserve)."
          className="text-sm text-[var(--text-secondary)] max-w-2xl"
        />
      </div>

      <TxFeedbackBanner state={txState} onReset={reset} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Vault Picker */}
        <div className="lg:col-span-7 space-y-4">
          <h2 className="text-sm font-semibold inline-flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#0047FF]" aria-hidden="true" />
            Select Lending Vault
          </h2>
          <SkeletonReveal
            isLoading={marketsLoading || !markets || markets.length === 0}
            className="space-y-3"
            skeleton={
              <>
                {[0, 1, 2].map((i) => (
                  <Card key={i} className="p-4 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <Skeleton className="w-10 h-10 rounded-full" />
                        <div className="space-y-1.5">
                          <Skeleton className="h-4 w-40" />
                          <Skeleton className="h-3 w-48" />
                        </div>
                      </div>
                      <div className="space-y-1.5 flex flex-col items-end">
                        <Skeleton className="h-4 w-20" />
                        <Skeleton className="h-3 w-24" />
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[var(--border-subtle)]">
                      <Skeleton className="h-8 w-full" />
                      <Skeleton className="h-8 w-full" />
                      <Skeleton className="h-8 w-full" />
                    </div>
                  </Card>
                ))}
              </>
            }
          >
            {(markets ?? []).map((m) => {
              const active = m.descriptor.key === market?.descriptor.key;
              const userSup = supplierPositions?.find((s) => s.marketId === m.descriptor.id);
              return (
                <button
                  key={m.descriptor.id}
                  type="button"
                  onClick={() => {
                    setSelectedKey(m.descriptor.key);
                  }}
                  className={cn(
                    "w-full p-4 rounded-xl border text-left transition-colors cursor-pointer space-y-3",
                    active
                      ? "border-[#0052FF] bg-[var(--brand-blue-tint)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]"
                  )}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={getStockLogoForTokenAddress(m.descriptor.isolatedCollateralAddress)}
                        alt={m.descriptor.name}
                        width={38}
                        height={38}
                        className="w-9.5 h-9.5 rounded-full object-contain"
                      />
                      <div>
                        <p className="text-sm font-semibold">{m.descriptor.name}</p>
                        <p className="text-xs text-[var(--text-muted)]">
                          {m.descriptor.marketType} · Free Liquidity:{" "}
                          <span className="font-mono">{formatUsdc(m.availableLiquidity)}</span>
                        </p>
                      </div>
                    </div>
                    <div className="text-right font-mono tabular-nums">
                      <p className="text-sm font-semibold text-[var(--status-healthy)]">
                        {formatRayPercent(m.supplyAprRay)} APR
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        Est. {formatRayPercent(m.estimatedSupplyApyRay)} APY
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs font-mono tabular-nums pt-2 border-t border-[var(--border-subtle)]">
                    <div>
                      <span className="font-sans text-[var(--text-muted)] block">Total Supplied</span>
                      {formatUsdc(m.totalSupplierAssets)}
                    </div>
                    <div>
                      <span className="font-sans text-[var(--text-muted)] block">Utilization</span>
                      {formatRayPercent(m.utilizationRay)}
                    </div>
                    <div>
                      <span className="font-sans text-[var(--text-muted)] block">Your Claim</span>
                      {userSup ? formatUsdc(userSup.underlyingClaimAssets) : "$0.00"}
                    </div>
                  </div>
                </button>
              );
            })}
          </SkeletonReveal>
        </div>

        {/* Deposit / Withdraw Panel */}
        <div className="lg:col-span-5">
          <Card className="p-6 space-y-5 sticky top-36">
            <div className="flex items-center gap-6 border-b border-[var(--border-subtle)] pb-3">
              <button
                type="button"
                onClick={() => {
                  setMode("deposit");
                  setAmountInput("");
                }}
                className={cn(
                  "inline-flex items-center gap-1.5 pb-1.5 text-xs font-semibold cursor-pointer transition-colors merged-underline-hover",
                  mode === "deposit"
                    ? "text-[#0047FF] merged-underline-active"
                    : "text-[var(--text-secondary)] hover:text-[#0047FF]"
                )}
              >
                <ArrowDownToLine className="w-3.5 h-3.5" aria-hidden="true" />
                Deposit USDC
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("withdraw");
                  setAmountInput("");
                }}
                className={cn(
                  "inline-flex items-center gap-1.5 pb-1.5 text-xs font-semibold cursor-pointer transition-colors merged-underline-hover",
                  mode === "withdraw"
                    ? "text-[#0047FF] merged-underline-active"
                    : "text-[var(--text-secondary)] hover:text-[#0047FF]"
                )}
              >
                <ArrowUpFromLine className="w-3.5 h-3.5" aria-hidden="true" />
                Withdraw USDC
              </button>
            </div>

            {isConnected &&
            mode === "deposit" &&
            walletBalances &&
            walletBalances.usdcBalance === 0n ? (
              <div className="rounded-xl border border-[#0052FF]/25 bg-[var(--brand-blue-tint)] p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="text-xs font-semibold text-[var(--text-primary)]">
                    Need mUSDC on Base Sepolia?
                  </p>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    Claim 10,000 mUSDC + 50 mAAPL + 50 mNVDA.
                  </p>
                  {faucet.error ? (
                    <p className="text-[11px] text-[var(--status-danger)] pt-1">{faucet.error}</p>
                  ) : null}
                </div>
                <Button
                  type="button"
                  size="sm"
                  disabled={faucet.claiming}
                  onClick={() => void faucet.claim()}
                >
                  {faucet.claiming ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      {faucet.phase === "confirming" ? "Sign in wallet…" : "Minting…"}
                    </>
                  ) : (
                    <>
                      <Droplets className="w-3.5 h-3.5" />
                      Mint 10k mUSDC
                    </>
                  )}
                </Button>
              </div>
            ) : null}

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="supply-amount" className="text-[var(--text-secondary)]">
                  {mode === "deposit" ? "Supply Amount (mUSDC)" : "Withdraw Amount (mUSDC)"}
                </label>
                <span className="font-mono text-[var(--text-muted)] tabular-nums">
                  {mode === "deposit"
                    ? `Wallet: ${walletBalances ? formatUsdc(walletBalances.usdcBalance) : "--"}`
                    : `Free Withdraw: ${formatUsdc(maxWithdraw)}`}
                </span>
              </div>

              <div className="flex gap-2">
                <input
                  id="supply-amount"
                  type="number"
                  min="0"
                  step="any"
                  inputMode="decimal"
                  placeholder="0.00"
                  value={amountInput}
                  onChange={(e) => {
                    setAmountInput(e.target.value);
                  }}
                  className="flex-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-strong)] px-3.5 py-2.5 text-sm font-mono tabular-nums"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  disabled={
                    mode === "deposit"
                      ? !walletBalances || walletBalances.usdcBalance <= 0n
                      : maxWithdraw <= 0n
                  }
                  onClick={() => {
                    if (mode === "deposit" && walletBalances) {
                      setAmountInput(formatUnits(walletBalances.usdcBalance, 6));
                    } else if (mode === "withdraw") {
                      setAmountInput(formatUnits(maxWithdraw, 6));
                    }
                  }}
                >
                  Max
                </Button>
              </div>
              {exceedsWalletUsdc ? (
                <p className="text-xs text-[var(--status-warn)]">
                  Amount exceeds your wallet mUSDC balance.
                </p>
              ) : null}
            </div>

            {/* Honest Liquidity Constraint Warning */}
            {supplierPos?.liquidityConstrained || exceedsFreeWithdraw ? (
              <div className="rounded-lg border border-[var(--status-warn)]/40 bg-[var(--status-warn-bg)] p-3 flex items-start gap-2 text-xs text-[var(--text-secondary)]">
                <AlertTriangle className="w-4 h-4 text-[var(--status-warn)] shrink-0 mt-0.5" />
                <span>
                  Immediate withdrawal is bounded by unborrowed pool liquidity (
                  <strong className="font-mono text-[var(--text-primary)]">
                    {formatUsdc(maxWithdraw)}
                  </strong>
                  ). Borrowed funds must be repaid before the remaining balance can be withdrawn.
                </span>
              </div>
            ) : null}

            <dl className="space-y-2 text-xs tabular-nums border-t border-[var(--border-subtle)] pt-3">
              <div className="flex justify-between">
                <dt className="text-[var(--text-secondary)]">Your Vault Shares</dt>
                <dd className="font-mono">
                  {supplierPos ? Number(formatUnits(supplierPos.shareBalance, 6)).toFixed(4) : "0.0000"}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[var(--text-secondary)]">Underlying USDC Claim</dt>
                <dd className="font-mono font-medium">
                  {supplierPos ? formatUsdc(supplierPos.underlyingClaimAssets) : "$0.00"}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[var(--text-secondary)]">Available Withdrawal Liquidity</dt>
                <dd className="font-mono">{formatUsdc(maxWithdraw)}</dd>
              </div>
            </dl>

            {mode === "deposit" ? (
              <div className="grid grid-cols-2 gap-2.5">
                <Button
                  type="button"
                  variant="secondary"
                  disabled={
                    !isConnected ||
                    busy ||
                    parsedUsdc <= 0n ||
                    exceedsWalletUsdc ||
                    hasSufficientAllowance
                  }
                  onClick={handleApprove}
                >
                  {hasSufficientAllowance ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-[var(--status-healthy)]" />
                      Approved
                    </>
                  ) : (
                    "1. Approve USDC"
                  )}
                </Button>
                <Button
                  type="button"
                  disabled={
                    !isConnected ||
                    busy ||
                    parsedUsdc <= 0n ||
                    exceedsWalletUsdc ||
                    needsApproval
                  }
                  onClick={handleDeposit}
                >
                  <Coins className="w-4 h-4" />
                  2. Supply
                </Button>
              </div>
            ) : (
              <Button
                type="button"
                size="lg"
                className="w-full"
                disabled={!isConnected || busy || parsedUsdc <= 0n || exceedsFreeWithdraw}
                onClick={handleWithdraw}
              >
                Withdraw {parsedUsdc > 0n ? formatUsdc(parsedUsdc) : "USDC"}
              </Button>
            )}
          </Card>
        </div>
      </div>
    </DashboardEntrance>
  );
}

export default function SupplyPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-8" aria-busy="true">
          <div className="space-y-2">
            <Skeleton className="h-9 w-48" />
            <Skeleton className="h-4 w-96 max-w-full" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 space-y-3">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-28 w-full rounded-2xl" />
              ))}
            </div>
            <div className="lg:col-span-5">
              <Skeleton className="h-72 w-full rounded-2xl" />
            </div>
          </div>
        </div>
      }
    >
      <SupplyFlowInner />
    </Suspense>
  );
}
