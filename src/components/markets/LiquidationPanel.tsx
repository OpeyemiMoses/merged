"use client";

import React, { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Flame, Search, ShieldCheck } from "lucide-react";
import { formatUnits, isAddress, parseUnits, type Address } from "viem";
import { useAccount } from "wagmi";
import {
  Button,
  Card,
  EmptyState,
  HealthBadge,
  TxFeedbackBanner,
} from "@/components/ui/Primitives";
import { getAllowlistedAssetByAddress } from "@/config/assets";
import { BASE_SEPOLIA_CONFIG } from "@/config/contracts";
import { useContractAction } from "@/hooks/useContractAction";
import {
  useMarkets,
  useTokenAllowance,
  useUserPositions,
  useWalletTokenBalances,
} from "@/hooks/useMergedData";
import { buildErc20ApproveTx, buildLiquidateTx } from "@/lib/contracts/transactionService";
import { formatBpsPercent, formatUsdc, formatWadUsd } from "@/lib/formatting/format";
import { WAD } from "@/lib/risk/riskEngine";
import { shortenAddress } from "@/lib/utils";
import type { UserPositionSnapshot } from "@/types/protocol";

export function LiquidationPanel() {
  const { address: connectedAddress, isConnected } = useAccount();
  const { data: markets } = useMarkets();
  const { data: walletBalances } = useWalletTokenBalances();
  const { txState, execute, reset, busy } = useContractAction();

  const [borrowerInput, setBorrowerInput] = useState("");
  const inspectedAddress: Address | undefined = useMemo(() => {
    const trimmed = borrowerInput.trim();
    if (trimmed && isAddress(trimmed)) return trimmed as Address;
    return connectedAddress;
  }, [borrowerInput, connectedAddress]);

  const { data: positions, isLoading } = useUserPositions(inspectedAddress);
  const [selectedPosition, setSelectedPosition] = useState<UserPositionSnapshot | null>(null);
  const [selectedCollateral, setSelectedCollateral] = useState<Address | null>(null);
  const [repayInput, setRepayInput] = useState("");

  const activeMarket = useMemo(
    () => markets?.find((m) => m.descriptor.id === selectedPosition?.marketId),
    [markets, selectedPosition]
  );

  const activeCollateral: Address | undefined =
    selectedCollateral ??
    selectedPosition?.holdings.find((h) => h.rawAmount > 0n)?.tokenAddress ??
    activeMarket?.descriptor.supportedCollateralAddresses[0];

  const { data: usdcAllowance = 0n } = useTokenAllowance(
    BASE_SEPOLIA_CONFIG.contracts.usdc,
    activeMarket?.descriptor.poolAddress
  );

  const parsedRepay = useMemo(() => {
    try {
      return repayInput.trim() ? parseUnits(repayInput.trim(), 6) : 0n;
    } catch {
      return 0n;
    }
  }, [repayInput]);

  const needsApproval = parsedRepay > 0n && usdcAllowance < parsedRepay;
  const hasApproval = parsedRepay > 0n && usdcAllowance >= parsedRepay;

  const activePositions = useMemo(
    () => (positions ?? []).filter((p) => p.debtAssets > 0n || p.collateralValueUsdWad > 0n),
    [positions]
  );

  const handleApprove = async () => {
    if (!activeMarket || parsedRepay <= 0n) return;
    await execute(
      buildErc20ApproveTx({
        tokenAddress: BASE_SEPOLIA_CONFIG.contracts.usdc,
        spender: activeMarket.descriptor.poolAddress,
        amount: parsedRepay,
      })
    );
  };

  const handleLiquidate = async () => {
    if (!selectedPosition || !inspectedAddress || !activeCollateral || parsedRepay <= 0n) return;
    const ok = await execute(
      buildLiquidateTx({
        marketId: selectedPosition.marketId,
        borrower: inspectedAddress,
        collateralToken: activeCollateral,
        repayAmount: parsedRepay,
        minCollateralSeized: 1n,
      })
    );
    if (ok) {
      setRepayInput("");
      setSelectedPosition(null);
    }
  };

  return (
    <div className="space-y-6">
      <TxFeedbackBanner state={txState} onReset={reset} />

      <Card className="p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-base font-semibold inline-flex items-center gap-2">
              <Flame className="w-4 h-4 text-[#0047FF]" aria-hidden="true" />
              Position Health Inspector &amp; Liquidations
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Inspect any borrower wallet on Base Sepolia. Positions with Health Factor at or below
              1.00 can be liquidated permissionlessly for a 5% collateral bonus.
            </p>
          </div>
          {connectedAddress ? (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setBorrowerInput(connectedAddress)}
            >
              Inspect My Wallet
            </Button>
          ) : null}
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="text"
              placeholder="Paste borrower address (0x...)"
              value={borrowerInput}
              onChange={(e) => {
                setBorrowerInput(e.target.value);
                setSelectedPosition(null);
              }}
              className="w-full rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] pl-10 pr-4 py-2.5 text-sm font-mono"
            />
          </div>
        </div>

        {borrowerInput.trim() && !isAddress(borrowerInput.trim()) ? (
          <p className="text-xs text-[var(--status-warn)]">
            Enter a valid 42-character wallet address starting with 0x.
          </p>
        ) : null}
      </Card>

      {!inspectedAddress ? (
        <EmptyState
          title="Enter a wallet address to inspect"
          description="Connect your wallet or paste any Base Sepolia borrower address above to inspect live collateral health and liquidation eligibility."
        />
      ) : isLoading ? (
        <Card className="p-6 text-sm text-[var(--text-secondary)]">
          Checking live Base Sepolia positions for {shortenAddress(inspectedAddress)}…
        </Card>
      ) : activePositions.length === 0 ? (
        <EmptyState
          title="No active debt positions found"
          description={`Wallet ${shortenAddress(inspectedAddress)} currently has no open borrowing positions across Merged markets.`}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {activePositions.map((pos) => {
            const market = markets?.find((m) => m.descriptor.id === pos.marketId);
            const liquidatable = pos.debtAssets > 0n && pos.healthFactorWad <= WAD;
            const maxCloseAssets =
              pos.debtAssets <= 10_000_000n ? pos.debtAssets : pos.debtAssets / 2n;

            return (
              <Card key={pos.marketId} className="p-6 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold">{market?.descriptor.name ?? pos.marketType}</p>
                    <p className="text-xs text-[var(--text-muted)] font-mono mt-0.5">
                      Borrower: {shortenAddress(inspectedAddress)}
                    </p>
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
                    <span className="font-sans text-[var(--text-muted)] block">LTV</span>
                    {formatBpsPercent(pos.currentLtvBps)}
                  </div>
                </div>

                {liquidatable ? (
                  <Button
                    size="sm"
                    variant="danger"
                    className="w-full"
                    onClick={() => {
                      setSelectedPosition(pos);
                      setSelectedCollateral(
                        pos.holdings.find((h) => h.rawAmount > 0n)?.tokenAddress ?? null
                      );
                      setRepayInput((Number(maxCloseAssets) / 1e6).toFixed(2));
                    }}
                  >
                    <Flame className="w-3.5 h-3.5" />
                    Liquidate Position (Up to {formatUsdc(maxCloseAssets)})
                  </Button>
                ) : (
                  <div className="rounded-xl bg-[var(--status-healthy-bg)] px-3.5 py-2.5 text-xs text-[var(--status-healthy)] inline-flex items-center gap-2 w-full">
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    Healthy position. Not eligible for liquidation.
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {selectedPosition && activeMarket ? (
        <Card className="p-6 space-y-5 border-[#0047FF]/40">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold">
                Execute Liquidation: {activeMarket.descriptor.name}
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Repay unhealthy borrower debt in mUSDC to seize discounted stock collateral directly
                to your wallet.
              </p>
            </div>
            <Button size="sm" variant="ghost" onClick={() => setSelectedPosition(null)}>
              Cancel
            </Button>
          </div>

          {selectedPosition.holdings.filter((h) => h.rawAmount > 0n).length > 1 ? (
            <div className="flex flex-wrap gap-2">
              {selectedPosition.holdings
                .filter((h) => h.rawAmount > 0n)
                .map((h) => {
                  const cfg = getAllowlistedAssetByAddress(h.tokenAddress);
                  const active = h.tokenAddress.toLowerCase() === activeCollateral?.toLowerCase();
                  return (
                    <button
                      key={h.tokenAddress}
                      type="button"
                      onClick={() => setSelectedCollateral(h.tokenAddress)}
                      className={
                        active
                          ? "px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#0047FF] text-white cursor-pointer"
                          : "px-3 py-1.5 rounded-xl text-xs font-semibold bg-[var(--bg-elevated)] text-[var(--text-secondary)] cursor-pointer"
                      }
                    >
                      Seize {cfg?.symbol ?? shortenAddress(h.tokenAddress)}
                    </button>
                  );
                })}
            </div>
          ) : null}

          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <label htmlFor="liq-repay" className="text-[var(--text-secondary)]">
                Debt to Repay (mUSDC)
              </label>
              <span className="font-mono text-[var(--text-muted)] tabular-nums">
                Your Wallet: {walletBalances ? formatUsdc(walletBalances.usdcBalance) : "--"}
              </span>
            </div>
            <div className="flex gap-2">
              <input
                id="liq-repay"
                type="number"
                min="0"
                step="any"
                value={repayInput}
                onChange={(e) => setRepayInput(e.target.value)}
                className="flex-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] px-3.5 py-2.5 text-sm font-mono"
              />
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={!selectedPosition || selectedPosition.debtAssets <= 0n}
                onClick={() => {
                  const maxClose =
                    selectedPosition.debtAssets <= 10_000_000n
                      ? selectedPosition.debtAssets
                      : selectedPosition.debtAssets / 2n;
                  const walletCap = walletBalances?.usdcBalance ?? maxClose;
                  const cap = maxClose < walletCap ? maxClose : walletCap;
                  setRepayInput(formatUnits(cap, 6));
                }}
              >
                Max
              </Button>
            </div>
          </div>

          <div className="rounded-xl border border-[var(--status-warn)]/35 bg-[var(--status-warn-bg)] p-3 text-xs text-[var(--text-secondary)] flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-[var(--status-warn)] shrink-0 mt-0.5" />
            <span>
              Up to 50% of debt can be repaid in a single liquidation (100% if remaining debt is at
              or below $10). Live price feeds must be valid at execution time.
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Button
              type="button"
              variant="secondary"
              disabled={!isConnected || busy || parsedRepay <= 0n || hasApproval}
              onClick={handleApprove}
            >
              {hasApproval ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-[var(--status-healthy)]" />
                  USDC Approved
                </>
              ) : (
                "1. Approve mUSDC"
              )}
            </Button>
            <Button
              type="button"
              variant="danger"
              disabled={!isConnected || busy || parsedRepay <= 0n || needsApproval}
              onClick={handleLiquidate}
            >
              <Flame className="w-4 h-4" />
              2. Execute Liquidation
            </Button>
          </div>
        </Card>
      ) : null}
    </div>
  );
}
