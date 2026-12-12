"use client";

import React, { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, CheckCircle2, Coins } from "lucide-react";
import { formatUnits, parseUnits } from "viem";
import { useAccount } from "wagmi";
import {
  Button,
  Card,
  TestAssetTag,
  TxFeedbackBanner,
} from "@/components/ui/Primitives";
import { BASE_SEPOLIA_CONFIG } from "@/config/contracts";
import { BASE_SEPOLIA_MARKETS } from "@/config/markets";
import { useContractAction } from "@/hooks/useContractAction";
import {
  useMarkets,
  useSupplierPositions,
  useWalletTokenBalances,
} from "@/hooks/useMergedData";
import {
  buildErc20ApproveTx,
  buildSupplyDepositTx,
  buildSupplyWithdrawTx,
} from "@/lib/contracts/transactionService";
import { formatRayPercent, formatUsdc } from "@/lib/formatting/format";
import { cn, getMascotForTokenAddress } from "@/lib/utils";

function SupplyFlowInner() {
  const searchParams = useSearchParams();
  const initialKey = searchParams.get("market") ?? BASE_SEPOLIA_MARKETS[0]!.key;

  const { address, isConnected } = useAccount();
  const { data: markets } = useMarkets();
  const { data: supplierPositions } = useSupplierPositions();
  const { data: walletBalances } = useWalletTokenBalances();
  const { txState, execute, reset, busy } = useContractAction();

  const [selectedKey, setSelectedKey] = useState(initialKey);
  const [mode, setMode] = useState<"deposit" | "withdraw">("deposit");
  const [amountInput, setAmountInput] = useState("");
  const [approved, setApproved] = useState(false);

  const market = useMemo(
    () => markets?.find((m) => m.descriptor.key === selectedKey) ?? markets?.[0],
    [markets, selectedKey]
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

  const handleApprove = async () => {
    if (!market || parsedUsdc <= 0n) return;
    // SupplyVault._deposit routes safeTransferFrom via LendingPool.onVaultDeposit
    const ok = await execute(
      buildErc20ApproveTx({
        tokenAddress: BASE_SEPOLIA_CONFIG.contracts.usdc,
        spender: market.descriptor.poolAddress,
        amount: parsedUsdc,
      })
    );
    if (ok) setApproved(true);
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
      setApproved(false);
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
    <div className="space-y-6">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">Supply USDC</h1>
          <TestAssetTag label="ERC-4626 Vaults · Base Sepolia" />
        </div>
        <p className="text-sm text-[var(--text-secondary)]">
          Supply USDC into isolated or unified lending vaults to receive ERC-4626 shares backed
          strictly by realized borrower interest (90% supplier / 10% reserve).
        </p>
      </div>

      <TxFeedbackBanner state={txState} onReset={reset} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Vault Picker */}
        <div className="lg:col-span-7 space-y-3">
          <h2 className="text-sm font-semibold">Select Lending Vault</h2>
          <div className="space-y-3">
            {(markets ?? []).map((m) => {
              const active = m.descriptor.key === market?.descriptor.key;
              const userSup = supplierPositions?.find((s) => s.marketId === m.descriptor.id);
              return (
                <button
                  key={m.descriptor.id}
                  type="button"
                  onClick={() => {
                    setSelectedKey(m.descriptor.key);
                    setApproved(false);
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
                        src={getMascotForTokenAddress(m.descriptor.isolatedCollateralAddress)}
                        alt={m.descriptor.name}
                        width={40}
                        height={40}
                        className="w-10 h-10 object-contain"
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
          </div>
        </div>

        {/* Deposit / Withdraw Panel */}
        <div className="lg:col-span-5">
          <Card className="p-5 space-y-5 sticky top-24">
            <div className="grid grid-cols-2 p-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => {
                  setMode("deposit");
                  setAmountInput("");
                  setApproved(false);
                }}
                className={cn(
                  "py-2 rounded-md text-xs font-semibold cursor-pointer transition-colors",
                  mode === "deposit" ? "bg-[#0052FF] text-white" : "text-[var(--text-secondary)]"
                )}
              >
                Deposit USDC
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("withdraw");
                  setAmountInput("");
                }}
                className={cn(
                  "py-2 rounded-md text-xs font-semibold cursor-pointer transition-colors",
                  mode === "withdraw" ? "bg-[#0052FF] text-white" : "text-[var(--text-secondary)]"
                )}
              >
                Withdraw USDC
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="supply-amount" className="text-[var(--text-secondary)]">
                  {mode === "deposit" ? "Supply Amount (mUSDC)" : "Withdraw Amount (mUSDC)"}
                </label>
                <span className="font-mono text-[var(--text-muted)] tabular-nums">
                  {mode === "deposit"
                    ? `Wallet: ${walletBalances ? formatUsdc(walletBalances.usdcBalance) : "—"}`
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
                    setApproved(false);
                  }}
                  className="flex-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-strong)] px-3.5 py-2.5 text-sm font-mono tabular-nums"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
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
                  disabled={!isConnected || busy || parsedUsdc <= 0n}
                  onClick={handleApprove}
                >
                  {approved ? (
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
                  disabled={!isConnected || busy || parsedUsdc <= 0n}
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
    </div>
  );
}

export default function SupplyPage() {
  return (
    <Suspense fallback={<div className="text-sm text-[var(--text-secondary)]">Loading supply vaults…</div>}>
      <SupplyFlowInner />
    </Suspense>
  );
}
