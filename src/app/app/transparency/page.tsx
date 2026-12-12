"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, ExternalLink, Lock, ShieldAlert, ShieldCheck } from "lucide-react";
import { encodeFunctionData, parseUnits } from "viem";
import { useAccount } from "wagmi";
import {
  Button,
  Card,
  OracleStatusBadge,
  Skeleton,
  TxFeedbackBanner,
} from "@/components/ui/Primitives";
import { BASE_SEPOLIA_CHAIN_ID, getAddressExplorerUrl } from "@/config/chains";
import { BASE_SEPOLIA_CONFIG } from "@/config/contracts";
import { useContractAction } from "@/hooks/useContractAction";
import { useBaseSepoliaClient, useProtocolTransparency } from "@/hooks/useMergedData";
import { MockB20TokenAbi, MockUSDCAbi } from "@/lib/contracts/abis";
import { formatMultiplier, formatUsdc } from "@/lib/formatting/format";

const CONTRACT_LABELS: Record<string, string> = {
  marketRegistry: "Market Registry",
  oracleAdapter: "Price Oracle Adapter",
  interestRateModel: "Interest Rate Model",
  collateralVault: "Collateral Vault",
  positionManager: "Position Manager",
  liquidationEngine: "Liquidation Engine",
  protocolReserve: "Protocol Reserve",
  sequencerFeed: "Sequencer Status Feed",
  usdc: "USDC Token",
};

const CHECK_LABELS: Record<string, string> = {
  chainMatches: "Network verified",
  inProtocolAllowlist: "Verified stock asset",
  contractDeployed: "Active onchain contract",
  b20InterfaceVerified: "Stock standard supported",
  onchainRegistryAllowlisted: "Registered onchain",
  oracleHealthy: "Live price feed active",
  manualAdminEnabled: "Market enabled",
};

export default function TransparencyPage() {
  const { address, isConnected } = useAccount();
  const client = useBaseSepoliaClient();
  const { data, isLoading } = useProtocolTransparency();
  const { txState, execute, reset, busy } = useContractAction();

  // Strictly enforce onchain role check before exposing testnet admin mint actions (Blueprint Section 3.11)
  const [isTestnetAdmin, setIsTestnetAdmin] = useState(false);

  useEffect(() => {
    let active = true;
    async function checkAdminRole() {
      if (!address) {
        setIsTestnetAdmin(false);
        return;
      }
      try {
        const minterRole = await client.readContract({
          address: BASE_SEPOLIA_CONFIG.contracts.usdc,
          abi: MockUSDCAbi,
          functionName: "MINTER_ROLE",
        });
        const hasRole = await client.readContract({
          address: BASE_SEPOLIA_CONFIG.contracts.usdc,
          abi: MockUSDCAbi,
          functionName: "hasRole",
          args: [minterRole, address],
        });
        if (active) setIsTestnetAdmin(Boolean(hasRole));
      } catch {
        if (active) setIsTestnetAdmin(false);
      }
    }
    checkAdminRole();
    return () => {
      active = false;
    };
  }, [address, client]);

  const handleAdminMintTestBundle = async () => {
    if (!address || !isTestnetAdmin) return;
    await execute({
      chainId: BASE_SEPOLIA_CHAIN_ID,
      to: BASE_SEPOLIA_CONFIG.contracts.usdc,
      data: encodeFunctionData({
        abi: MockUSDCAbi,
        functionName: "mint",
        args: [address, parseUnits("10000", 6)],
      }),
      description: "Mint 10,000 Mock Test USDC (Base Sepolia Admin)",
    });
  };

  const handleAdminMintB20 = async (token: "mAAPL" | "mNVDA") => {
    if (!address || !isTestnetAdmin) return;
    const target =
      token === "mAAPL"
        ? BASE_SEPOLIA_CONFIG.mockMarkets.mAAPL
        : BASE_SEPOLIA_CONFIG.mockMarkets.mNVDA;
    await execute({
      chainId: BASE_SEPOLIA_CHAIN_ID,
      to: target,
      data: encodeFunctionData({
        abi: MockB20TokenAbi,
        functionName: "mint",
        args: [address, parseUnits("50", 18)],
      }),
      description: `Mint 50 Mock B20 ${token} (Base Sepolia Admin)`,
    });
  };

  const contractEntries = Object.entries(BASE_SEPOLIA_CONFIG.contracts);

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">
          Protocol Transparency
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Verified onchain contract addresses, collateral checks, live oracle feeds, and reserve
          timelock parameters.
        </p>
      </div>

      {/* Risk & Eligibility Disclosure */}
      <Card className="p-5 border-[var(--status-warn)]/35 bg-[var(--status-warn-bg)] space-y-2">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <ShieldAlert className="w-4 h-4 text-[var(--status-warn)]" />
          Network &amp; Risk Disclosure
        </div>
        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
          Merged currently operates on Base Sepolia testnet using unaudited smart contracts. Market
          price feeds reflect market prices only and do not price issuer insolvency, custody
          failure, or transfer freezes. Not available to US users.
        </p>
      </Card>

      {/* Core Deployed Contracts */}
      <Card className="p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Core Protocol Contracts</h2>
          <span className="text-xs font-mono text-[var(--text-muted)]">
            Reserve Timelock:{" "}
            {data ? `${Number(data.transparency.timelockDelay) / 3600}h` : "--"} · Floor:{" "}
            {data ? formatUsdc(data.transparency.reserveFloor) : "--"}
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {contractEntries.map(([name, addr]) => (
            <div
              key={name}
              className="p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <p className="font-semibold">{CONTRACT_LABELS[name] ?? name}</p>
                <p className="font-mono text-[11px] text-[var(--text-muted)] truncate">{addr}</p>
              </div>
              <a
                href={getAddressExplorerUrl(addr)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[#3B82F6] hover:underline shrink-0"
              >
                BaseScan
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          ))}
        </div>
      </Card>

      {/* Verified Collateral Assets */}
      <Card className="p-5 space-y-4">
        <h2 className="text-sm font-semibold">
          Verified Collateral Assets
        </h2>
        {isLoading ? (
          <Skeleton className="h-32 w-full" />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(data?.assetReports ?? []).map((rep) => (
              <div
                key={rep.candidate.tokenAddress}
                className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-3 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold">{rep.candidate.displayName}</p>
                    <p className="font-mono text-[11px] text-[var(--text-muted)]">
                      {rep.candidate.tokenAddress}
                    </p>
                  </div>
                  {rep.oracleStatus ? <OracleStatusBadge status={rep.oracleStatus} /> : null}
                </div>

                <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                  {Object.entries(rep.checks).map(([k, passed]) => (
                    <div key={k} className="flex items-center gap-1.5">
                      {passed ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[var(--status-healthy)] shrink-0" />
                      ) : (
                        <ShieldAlert className="w-3.5 h-3.5 text-[var(--status-danger)] shrink-0" />
                      )}
                      <span className="text-[var(--text-secondary)]">
                        {CHECK_LABELS[k] ?? k}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)] text-[11px]">
                  <span className="text-[var(--text-muted)]">
                    {rep.disclaimer ?? "Test asset, not a real stock"}
                  </span>
                  <span className="font-mono text-[var(--text-muted)]">
                    Multiplier:{" "}
                    {rep.onchainMultiplierWad ? formatMultiplier(rep.onchainMultiplierWad) : "1.0000x"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Admin Controls: strictly hidden from ordinary users */}
      {isConnected && isTestnetAdmin ? (
        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#0052FF]" />
              <h2 className="text-sm font-semibold">Liquidity &amp; Asset Controls</h2>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-mono text-[var(--text-muted)]">
              <ShieldCheck className="w-3.5 h-3.5" />
              Authorized Operator
            </span>
          </div>

          <TxFeedbackBanner state={txState} onReset={reset} />

          <div className="flex flex-wrap gap-2.5">
            <Button size="sm" disabled={busy} onClick={handleAdminMintTestBundle}>
              Mint 10,000 mUSDC
            </Button>
            <Button
              size="sm"
              variant="secondary"
              disabled={busy}
              onClick={() => handleAdminMintB20("mAAPL")}
            >
              Mint 50 mAAPL
            </Button>
            <Button
              size="sm"
              variant="secondary"
              disabled={busy}
              onClick={() => handleAdminMintB20("mNVDA")}
            >
              Mint 50 mNVDA
            </Button>
          </div>
        </Card>
      ) : null}
    </div>
  );
}
