"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  Droplets,
  Gauge,
  Landmark,
  Layers,
  Loader2,
  Lock,
  ShieldCheck,
} from "lucide-react";
import { formatUnits, parseUnits, type Address } from "viem";
import { useAccount } from "wagmi";
import { DashboardEntrance } from "@/components/motion/MotionPrimitives";
import { RiseText, WriteInText } from "@/components/motion/TextAnimations";
import {
  Button,
  Card,
  HealthBadge,
  OracleStatusBadge,
  Skeleton,
  SkeletonReveal,
  TxFeedbackBanner,
} from "@/components/ui/Primitives";
import { getAllowlistedAssetByAddress } from "@/config/assets";
import { BASE_SEPOLIA_CONFIG } from "@/config/contracts";
import { BASE_SEPOLIA_MARKETS } from "@/config/markets";
import { useContractAction } from "@/hooks/useContractAction";
import {
  useFaucetClaim,
  useMarkets,
  useTokenAllowance,
  useUserPosition,
  useWalletTokenBalances,
} from "@/hooks/useMergedData";
import {
  buildBorrowTx,
  buildDepositCollateralTx,
  buildErc20ApproveTx,
} from "@/lib/contracts/transactionService";
import {
  formatBpsPercent,
  formatMultiplier,
  formatRayPercent,
  formatUsdc,
  formatWadUsd,
} from "@/lib/formatting/format";
import { MAX_UINT256, previewPositionRisk, WAD } from "@/lib/risk/riskEngine";
import { cn, getStockLogoForTokenAddress } from "@/lib/utils";

function BorrowFlowInner() {
  const searchParams = useSearchParams();
  const initialMarketKey = searchParams.get("market") ?? BASE_SEPOLIA_MARKETS[0]!.key;

  const { isConnected } = useAccount();
  const { data: markets, isLoading: marketsLoading } = useMarkets();
  const { data: walletBalances } = useWalletTokenBalances();
  const { txState, execute, reset, busy } = useContractAction();

  const [selectedMarketKey, setSelectedMarketKey] = useState(initialMarketKey);
  const market = useMemo(
    () => markets?.find((m) => m.descriptor.key === selectedMarketKey) ?? markets?.[0],
    [markets, selectedMarketKey]
  );

  const [selectedTokenAddr, setSelectedTokenAddr] = useState<Address | null>(null);
  const activeTokenAddress: Address | undefined = useMemo(() => {
    if (!market) return undefined;
    if (
      selectedTokenAddr &&
      market.descriptor.supportedCollateralAddresses.some(
        (a) => a.toLowerCase() === selectedTokenAddr.toLowerCase()
      )
    ) {
      return selectedTokenAddr;
    }
    return market.descriptor.supportedCollateralAddresses[0];
  }, [market, selectedTokenAddr]);

  const { data: userPosition } = useUserPosition(market?.descriptor.id);
  const { data: collateralAllowance = 0n } = useTokenAllowance(
    activeTokenAddress,
    BASE_SEPOLIA_CONFIG.contracts.collateralVault
  );
  const faucet = useFaucetClaim();

  const [collateralInput, setCollateralInput] = useState("");
  const [borrowInput, setBorrowInput] = useState("");

  const assetCfg = activeTokenAddress ? getAllowlistedAssetByAddress(activeTokenAddress) : undefined;
  const activeOracle =
    market && activeTokenAddress ? market.oracles[activeTokenAddress] : undefined;

  const walletAssetBalance = useMemo(() => {
    if (!walletBalances || !activeTokenAddress) return null;
    return walletBalances.byAddress[activeTokenAddress.toLowerCase()] ?? null;
  }, [walletBalances, activeTokenAddress]);

  const parsedCollateralRaw = useMemo(() => {
    try {
      return collateralInput.trim() ? parseUnits(collateralInput.trim(), 18) : 0n;
    } catch {
      return 0n;
    }
  }, [collateralInput]);

  const parsedBorrowUsdc = useMemo(() => {
    try {
      return borrowInput.trim() ? parseUnits(borrowInput.trim(), 6) : 0n;
    } catch {
      return 0n;
    }
  }, [borrowInput]);

  // Live Solidity-parity preview incorporating both existing collateral AND pending input amounts
  const riskPreview = useMemo(() => {
    if (!market) return null;
    const baseHoldings = market.descriptor.supportedCollateralAddresses.map((addr) => {
      const cfg = getAllowlistedAssetByAddress(addr);
      const existing = userPosition?.holdings.find(
        (h) => h.tokenAddress.toLowerCase() === addr.toLowerCase()
      );
      const oracle = market.oracles[addr];
      const added =
        activeTokenAddress && addr.toLowerCase() === activeTokenAddress.toLowerCase()
          ? parsedCollateralRaw
          : 0n;

      return {
        tokenAddress: addr,
        rawAmount: (existing?.rawAmount ?? 0n) + added,
        tokenDecimals: cfg?.decimals ?? 18,
        price: oracle?.price ?? 0n,
        priceDecimals: oracle?.decimals ?? 8,
        oracleValid: Boolean(oracle?.valid),
        assetPaused: false,
        isB20: cfg?.b20InterfaceSupport ?? true,
        priceIncludesMultiplier: oracle?.priceIncludesMultiplier ?? true,
        multiplierWad: existing?.multiplierWad ?? 10n ** 18n,
        collateralFactorBps: cfg?.collateralFactorBps ?? 5000,
        liquidationThresholdBps: cfg?.liquidationThresholdBps ?? 6500,
        concentrationCapBps: cfg?.concentrationCapBps ?? 10000,
        volatilityHaircutBps: cfg?.volatilityHaircutBps ?? 0,
      };
    });

    return previewPositionRisk({
      marketType: market.descriptor.marketType,
      holdings: baseHoldings,
      debtAssets: (userPosition?.debtAssets ?? 0n) + parsedBorrowUsdc,
      availablePoolLiquidity: market.availableLiquidity,
      borrowCap: market.borrowCap,
      totalPoolBorrows: market.totalBorrows,
      borrowPaused: market.borrowPaused,
    });
  }, [market, userPosition, activeTokenAddress, parsedCollateralRaw, parsedBorrowUsdc]);

  const needsCollateralApproval =
    parsedCollateralRaw > 0n && collateralAllowance < parsedCollateralRaw;
  const hasSufficientCollateralAllowance =
    parsedCollateralRaw > 0n && collateralAllowance >= parsedCollateralRaw;
  const exceedsWalletCollateral =
    walletAssetBalance !== null && parsedCollateralRaw > walletAssetBalance.rawBalance;

  const handleApproveCollateral = async () => {
    if (!activeTokenAddress || parsedCollateralRaw <= 0n) return;
    await execute(
      buildErc20ApproveTx({
        tokenAddress: activeTokenAddress,
        spender: BASE_SEPOLIA_CONFIG.contracts.collateralVault,
        amount: parsedCollateralRaw,
      })
    );
  };

  const handleDepositCollateral = async () => {
    if (!market || !activeTokenAddress || parsedCollateralRaw <= 0n) return;
    const ok = await execute(
      buildDepositCollateralTx({
        marketId: market.descriptor.id,
        tokenAddress: activeTokenAddress,
        rawAmount: parsedCollateralRaw,
      })
    );
    if (ok) {
      setCollateralInput("");
    }
  };

  const handleBorrow = async () => {
    if (!market || parsedBorrowUsdc <= 0n) return;
    const ok = await execute(
      buildBorrowTx({
        marketId: market.descriptor.id,
        assets: parsedBorrowUsdc,
      })
    );
    if (ok) setBorrowInput("");
  };

  const currentMaxBorrow = userPosition?.maxBorrowAssets ?? 0n;
  const borrowExceedsCurrent = parsedBorrowUsdc > currentMaxBorrow;

  // Compute exact projected liquidation price (isolated) or buffer drop % (portfolio)
  const liquidationSummary = useMemo(() => {
    if (!riskPreview || !market || riskPreview.debtAssets === 0n || riskPreview.healthFactorWad === MAX_UINT256) {
      return { label: "No debt", sub: null as string | null };
    }
    const hfNum = Number(riskPreview.healthFactorWad) / Number(WAD);
    if (hfNum <= 0) return { label: "At risk", sub: null };
    const dropPct = Math.max(0, (1 - 1 / hfNum) * 100);

    if (market.descriptor.marketType === "ISOLATED" && activeOracle && activeOracle.price > 0n) {
      const currentPrice = Number(formatUnits(activeOracle.price, activeOracle.decimals));
      const liqPrice = currentPrice / hfNum;
      return {
        label: `$${liqPrice.toFixed(2)}`,
        sub: `-${dropPct.toFixed(1)}% from $${currentPrice.toFixed(2)}`,
      };
    }

    return {
      label: `-${dropPct.toFixed(1)}% portfolio drop`,
      sub: "Weighted collateral buffer",
    };
  }, [riskPreview, market, activeOracle]);

  return (
    <DashboardEntrance className="space-y-8">
      <div className="space-y-2">
        <RiseText
          as="h1"
          mode="mount"
          text="Borrow USDC"
          stagger={0.05}
          className="text-3xl font-bold tracking-tight"
        />
        <WriteInText
          as="p"
          mode="mount"
          delay={0.1}
          granularity="word"
          stepDelay={0.02}
          text="Deposit verified stock collateral into an isolated market or unified portfolio and borrow USDC with no fixed repayment deadline."
          className="text-sm text-[var(--text-secondary)] max-w-2xl"
        />
      </div>

      <TxFeedbackBanner state={txState} onReset={reset} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Guided Step Flow */}
        <div className="lg:col-span-7 space-y-6">
          {/* Step 1: Choose Market */}
          <Card className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold inline-flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#0047FF]" aria-hidden="true" />
                1. Select Market Mode
              </h2>
              <span className="text-xs text-[var(--text-muted)]">Isolated or Unified Portfolio</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {BASE_SEPOLIA_MARKETS.map((m) => {
                const active = m.key === market?.descriptor.key;
                return (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => {
                      setSelectedMarketKey(m.key);
                    }}
                    className={cn(
                      "p-3 rounded-xl border text-left transition-colors cursor-pointer flex items-center gap-2.5",
                      active
                        ? "border-[#0052FF] bg-[var(--brand-blue-tint)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]"
                    )}
                  >
                    <img
                      src={getStockLogoForTokenAddress(m.isolatedCollateralAddress)}
                      alt={m.name}
                      width={30}
                      height={30}
                      className="w-7.5 h-7.5 rounded-full object-contain shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate">{m.name}</p>
                      <p className="text-[11px] text-[var(--text-muted)]">{m.marketType}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </Card>

          {/* Step 2: Select & Deposit B20 Collateral */}
          <Card className="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold inline-flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#0047FF]" aria-hidden="true" />
                2. Deposit Stock Collateral
              </h2>
              {activeOracle ? <OracleStatusBadge status={activeOracle.status} /> : null}
            </div>

            {market && market.descriptor.supportedCollateralAddresses.length > 1 ? (
              <div className="flex flex-wrap gap-2">
                {market.descriptor.supportedCollateralAddresses.map((addr) => {
                  const cfg = getAllowlistedAssetByAddress(addr);
                  const active = addr.toLowerCase() === activeTokenAddress?.toLowerCase();
                  return (
                    <button
                      key={addr}
                      type="button"
                      onClick={() => {
                        setSelectedTokenAddr(addr);
                      }}
                      className={cn(
                        "px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer",
                        active
                          ? "border-[#0052FF] bg-[#0052FF] text-white"
                          : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
                      )}
                    >
                      {cfg?.symbol ?? addr}
                    </button>
                  );
                })}
              </div>
            ) : null}

            {isConnected && walletAssetBalance && walletAssetBalance.rawBalance === 0n ? (
              <div className="rounded-xl border border-[#0052FF]/25 bg-[var(--brand-blue-tint)] p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="text-xs font-semibold text-[var(--text-primary)]">
                    Need {assetCfg?.symbol ?? "B20"} collateral on Base Sepolia?
                  </p>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    Mint 50 of all 6 mock stocks (mAAPL, mNVDA, mMSFT, mAMZN, mTSLA, mGOOGL) and 10,000 mUSDC directly to your wallet.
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
                      Mint Test Tokens
                    </>
                  )}
                </Button>
              </div>
            ) : null}

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="collateral-amount" className="text-[var(--text-secondary)]">
                  Deposit Amount ({assetCfg?.symbol ?? "B20"})
                </label>
                <span className="font-mono text-[var(--text-muted)] tabular-nums">
                  Wallet:{" "}
                  {walletAssetBalance
                    ? `${Number(formatUnits(walletAssetBalance.rawBalance, 18)).toFixed(4)} raw (${Number(formatUnits(walletAssetBalance.scaledBalance, 18)).toFixed(4)} share-eq)`
                    : "Connect wallet"}
                </span>
              </div>

              <div className="flex gap-2">
                <input
                  id="collateral-amount"
                  type="number"
                  min="0"
                  step="any"
                  inputMode="decimal"
                  placeholder="0.00"
                  value={collateralInput}
                  onChange={(e) => {
                    setCollateralInput(e.target.value);
                  }}
                  className="flex-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-strong)] px-3.5 py-2.5 text-sm font-mono tabular-nums"
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={!walletAssetBalance || walletAssetBalance.rawBalance <= 0n}
                  onClick={() => {
                    if (walletAssetBalance) {
                      setCollateralInput(formatUnits(walletAssetBalance.rawBalance, 18));
                    }
                  }}
                >
                  Max
                </Button>
              </div>

              {exceedsWalletCollateral ? (
                <p className="text-xs text-[var(--status-warn)]">
                  Amount exceeds your wallet {assetCfg?.symbol ?? "collateral"} balance.
                </p>
              ) : null}
            </div>

            {assetCfg && activeOracle ? (
              <div className="grid grid-cols-3 gap-2 text-[11px] bg-[var(--bg-elevated)] rounded-lg p-3 font-mono tabular-nums">
                <div>
                  <span className="font-sans text-[var(--text-muted)] block">Oracle Price</span>
                  ${Number(formatUnits(activeOracle.price, activeOracle.decimals)).toFixed(2)}
                </div>
                <div>
                  <span className="font-sans text-[var(--text-muted)] block">B20 Multiplier</span>
                  {formatMultiplier(walletAssetBalance?.multiplierWad ?? 10n ** 18n)}
                </div>
                <div>
                  <span className="font-sans text-[var(--text-muted)] block">Max LTV / Liq</span>
                  {formatBpsPercent(assetCfg.collateralFactorBps, 0)} /{" "}
                  {formatBpsPercent(assetCfg.liquidationThresholdBps, 0)}
                </div>
              </div>
            ) : null}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <Button
                type="button"
                variant="secondary"
                disabled={
                  !isConnected ||
                  busy ||
                  parsedCollateralRaw <= 0n ||
                  exceedsWalletCollateral ||
                  hasSufficientCollateralAllowance
                }
                onClick={handleApproveCollateral}
              >
                {hasSufficientCollateralAllowance ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-[var(--status-healthy)]" />
                    Approved
                  </>
                ) : (
                  `1. Approve ${assetCfg?.symbol ?? "Collateral"}`
                )}
              </Button>
              <Button
                type="button"
                disabled={
                  !isConnected ||
                  busy ||
                  parsedCollateralRaw <= 0n ||
                  exceedsWalletCollateral ||
                  needsCollateralApproval
                }
                onClick={handleDepositCollateral}
              >
                <Lock className="w-4 h-4" />
                2. Deposit Collateral
              </Button>
            </div>
          </Card>

          {/* Step 3: Borrow USDC */}
          <Card className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold inline-flex items-center gap-2">
                <Landmark className="w-4 h-4 text-[#0047FF]" aria-hidden="true" />
                3. Borrow USDC
              </h2>
              <span className="text-xs font-mono text-[var(--text-muted)] tabular-nums">
                Onchain Max Borrow: {formatUsdc(currentMaxBorrow)}
              </span>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="borrow-amount" className="text-[var(--text-secondary)]">
                  Borrow Amount (mUSDC)
                </label>
                <span className="font-mono text-[var(--text-muted)] tabular-nums">
                  Pool Free Liquidity: {market ? formatUsdc(market.availableLiquidity) : "--"}
                </span>
              </div>

              <div className="flex gap-2">
                <input
                  id="borrow-amount"
                  type="number"
                  min="0"
                  step="any"
                  inputMode="decimal"
                  placeholder="0.00"
                  value={borrowInput}
                  onChange={(e) => setBorrowInput(e.target.value)}
                  className="flex-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-strong)] px-3.5 py-2.5 text-sm font-mono tabular-nums"
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={currentMaxBorrow <= 0n}
                  onClick={() => setBorrowInput(formatUnits(currentMaxBorrow, 6))}
                >
                  Max
                </Button>
              </div>

              {/* 1-Click Borrow Presets */}
              <div className="grid grid-cols-3 gap-2 pt-1">
                {[
                  {
                    label: "Conservative",
                    sub: "25% LTV",
                    compute: () => {
                      const colUsd = userPosition?.collateralValueUsdWad ?? 0n;
                      const debt = userPosition?.debtAssets ?? 0n;
                      const targetTotalUsdc = (colUsd * 25n) / (100n * 10n ** 12n);
                      const additional = targetTotalUsdc > debt ? targetTotalUsdc - debt : 0n;
                      return additional > currentMaxBorrow ? currentMaxBorrow : additional;
                    },
                  },
                  {
                    label: "Balanced",
                    sub: "40% LTV",
                    compute: () => {
                      const colUsd = userPosition?.collateralValueUsdWad ?? 0n;
                      const debt = userPosition?.debtAssets ?? 0n;
                      const targetTotalUsdc = (colUsd * 40n) / (100n * 10n ** 12n);
                      const additional = targetTotalUsdc > debt ? targetTotalUsdc - debt : 0n;
                      return additional > currentMaxBorrow ? currentMaxBorrow : additional;
                    },
                  },
                  {
                    label: "Max Available",
                    sub: "Up to limit",
                    compute: () => currentMaxBorrow,
                  },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    disabled={currentMaxBorrow <= 0n}
                    onClick={() => {
                      const amt = preset.compute();
                      setBorrowInput(amt > 0n ? formatUnits(amt, 6) : "");
                    }}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[#0047FF] hover:bg-[var(--brand-blue-tint)] px-3 py-2 text-left transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    <p className="text-xs font-semibold text-[var(--text-primary)]">{preset.label}</p>
                    <p className="text-[11px] font-mono text-[var(--text-muted)]">{preset.sub}</p>
                  </button>
                ))}
              </div>

              {borrowExceedsCurrent ? (
                <p className="text-xs text-[var(--status-warn)]">
                  Exceeds your currently deposited borrowing power ({formatUsdc(currentMaxBorrow)}).
                  Deposit collateral first or reduce the borrow amount.
                </p>
              ) : null}
            </div>

            {/* Mandatory Liquidation Risk Disclosure */}
            <div className="rounded-lg border border-[var(--status-warn)]/35 bg-[var(--status-warn-bg)] p-3 flex items-start gap-2.5 text-xs text-[var(--text-secondary)]">
              <AlertTriangle className="w-4 h-4 text-[var(--status-warn)] shrink-0 mt-0.5" />
              <span>
                Stock collateral is held in a non-custodial smart contract vault and{" "}
                <strong className="text-[var(--text-primary)]">can be liquidated</strong> if your
                Health Factor drops to or below 1.00 due to price movement or accrued interest.
              </span>
            </div>

            <Button
              type="button"
              size="lg"
              className="w-full"
              disabled={
                !isConnected ||
                busy ||
                parsedBorrowUsdc <= 0n ||
                borrowExceedsCurrent ||
                Boolean(market?.borrowPaused) ||
                !activeOracle?.valid
              }
              onClick={handleBorrow}
            >
              Confirm Borrow {parsedBorrowUsdc > 0n ? formatUsdc(parsedBorrowUsdc) : "USDC"}
            </Button>

            {/* 1-Click Handoff to Repay Agent */}
            <div className="rounded-2xl border border-[#0047FF]/20 bg-[var(--brand-blue-tint)] p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <Bot className="w-4 h-4 text-[#0047FF] shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-[var(--text-primary)]">
                    Protect This Loan with Repay Agent
                  </p>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    Arm 24/7 automatic Health Factor protection so your loan repays itself if stock
                    prices dip.
                  </p>
                </div>
              </div>
              <Link href="/app/agent">
                <Button type="button" size="sm">
                  Arm Guard
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Button>
              </Link>
            </div>
          </Card>
        </div>

        {/* Right: Live Risk & Position Summary */}
        <div className="lg:col-span-5 space-y-5">
          <Card className="p-6 space-y-5 sticky top-36">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold inline-flex items-center gap-2">
                <Gauge className="w-4 h-4 text-[#0047FF]" aria-hidden="true" />
                Live Position Preview
              </h2>
              {riskPreview ? <HealthBadge healthFactorWad={riskPreview.healthFactorWad} /> : null}
            </div>

            <SkeletonReveal
              isLoading={marketsLoading || !market}
              skeleton={
                <div className="space-y-3 py-1">
                  {[0, 1, 2, 3, 4, 5].map((i) => (
                    <div
                      key={i}
                      className="flex justify-between py-1.5 border-b border-[var(--border-subtle)]"
                    >
                      <Skeleton className="h-3.5 w-36" />
                      <Skeleton className="h-3.5 w-20" />
                    </div>
                  ))}
                </div>
              }
            >
              <dl className="space-y-2.5 text-xs tabular-nums">
                <div className="flex justify-between py-1.5 border-b border-[var(--border-subtle)]">
                  <dt className="text-[var(--text-secondary)]">Projected Collateral Value</dt>
                  <dd className="font-mono font-semibold">
                    {riskPreview ? formatWadUsd(riskPreview.collateralValueUsdWad) : "--"}
                  </dd>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[var(--border-subtle)]">
                  <dt className="text-[var(--text-secondary)]">Projected Borrow Power</dt>
                  <dd className="font-mono font-medium">
                    {riskPreview ? formatWadUsd(riskPreview.borrowPowerUsdWad) : "--"}
                  </dd>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[var(--border-subtle)]">
                  <dt className="text-[var(--text-secondary)]">Projected Total Debt</dt>
                  <dd className="font-mono font-semibold">
                    {riskPreview ? formatUsdc(riskPreview.debtAssets) : "--"}
                  </dd>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[var(--border-subtle)]">
                  <dt className="text-[var(--text-secondary)]">Projected LTV</dt>
                  <dd className="font-mono font-medium">
                    {riskPreview ? formatBpsPercent(riskPreview.currentLtvBps) : "0.00%"}
                  </dd>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[var(--border-subtle)]">
                  <dt className="text-[var(--text-secondary)]">
                    {market?.descriptor.marketType === "ISOLATED"
                      ? `Est. Liquidation Price (${assetCfg?.symbol ?? "Asset"})`
                      : "Liquidation Buffer"}
                  </dt>
                  <dd className="text-right">
                    <span className="font-mono font-semibold text-[var(--status-warn)] block">
                      {liquidationSummary.label}
                    </span>
                    {liquidationSummary.sub ? (
                      <span className="text-[11px] text-[var(--text-muted)]">
                        {liquidationSummary.sub}
                      </span>
                    ) : null}
                  </dd>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[var(--border-subtle)]">
                  <dt className="text-[var(--text-secondary)]">Variable Borrow APR</dt>
                  <dd className="font-mono font-medium">
                    {market ? formatRayPercent(market.borrowAprRay) : "--"}
                  </dd>
                </div>
                <div className="flex justify-between py-1.5">
                  <dt className="text-[var(--text-secondary)]">Repayment Deadline</dt>
                  <dd className="font-medium text-[var(--status-healthy)]">Open-ended (None)</dd>
                </div>
              </dl>
            </SkeletonReveal>

            <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 text-[var(--text-muted)]">
                <ShieldCheck className="w-3.5 h-3.5 text-[#0052FF]" />
                Live onchain preview
              </span>
              {market && userPosition && (userPosition.collateralValueUsdWad > 0n || userPosition.debtAssets > 0n) ? (
                <Link
                  href={`/app/positions/${market.descriptor.key}`}
                  className="text-[#3B82F6] font-medium hover:underline"
                >
                  Manage Position →
                </Link>
              ) : null}
            </div>
          </Card>
        </div>
      </div>
    </DashboardEntrance>
  );
}

export default function BorrowPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-8" aria-busy="true">
          <div className="space-y-2">
            <Skeleton className="h-9 w-48" />
            <Skeleton className="h-4 w-96 max-w-full" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 space-y-6">
              <Skeleton className="h-32 w-full rounded-2xl" />
              <Skeleton className="h-56 w-full rounded-2xl" />
            </div>
            <div className="lg:col-span-5">
              <Skeleton className="h-72 w-full rounded-2xl" />
            </div>
          </div>
        </div>
      }
    >
      <BorrowFlowInner />
    </Suspense>
  );
}
