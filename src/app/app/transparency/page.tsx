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
  TestAssetTag,
  TxFeedbackBanner,
} from "@/components/ui/Primitives";
import { BASE_SEPOLIA_CHAIN_ID, getAddressExplorerUrl } from "@/config/chains";
import { BASE_SEPOLIA_CONFIG } from "@/config/contracts";
import { useContractAction } from "@/hooks/useContractAction";
import { useBaseSepoliaClient, useProtocolTransparency } from "@/hooks/useMergedData";
import { MockB20TokenAbi, MockUSDCAbi } from "@/lib/contracts/abis";
import { formatMultiplier, formatUsdc } from "@/lib/formatting/format";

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
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">
            Protocol Transparency
          </h1>
          <TestAssetTag label="Base Sepolia (84532)" />
        </div>
        <p className="text-sm text-[var(--text-secondary)]">
          Verified onchain contract addresses, 7-step B20 allowlist checks, oracle provenance,
          reserve timelock controls, and honest hackathon safety boundaries.
        </p>
      </div>

      {/* Honest Security Boundary Banner */}
      <Card className="p-5 border-[var(--status-warn)]/35 bg-[var(--status-warn-bg)] space-y-2">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <ShieldAlert className="w-4 h-4 text-[var(--status-warn)]" />
          Pre-Production &amp; Issuer Risk Disclosure
        </div>
        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
          Merged is an <strong>unaudited hackathon prototype</strong> running strictly on Base
          Sepolia (84532). Base Mainnet lending is hard-blocked in both deployment scripts and the
          TypeScript SDK. Market price feeds do not price issuer insolvency, custody failure, or B20
          transfer freezes. Not available to US users.
        </p>
      </Card>

      {/* Core Deployed Contracts */}
      <Card className="p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Core Protocol Contracts (Base Sepolia)</h2>
          <span className="text-xs font-mono text-[var(--text-muted)]">
            Reserve Timelock:{" "}
            {data ? `${Number(data.transparency.timelockDelay) / 3600}h` : "—"} · Floor:{" "}
            {data ? formatUsdc(data.transparency.reserveFloor) : "—"}
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {contractEntries.map(([name, addr]) => (
            <div
              key={name}
              className="p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <p className="font-semibold capitalize">{name}</p>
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

      {/* 7-Step B20 Allowlist Verification Report */}
      <Card className="p-5 space-y-4">
        <h2 className="text-sm font-semibold">
          Live 7-Step B20 Collateral Allowlist Verification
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
                      <span className="text-[var(--text-secondary)]">{k}</span>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)] text-[11px]">
                  <TestAssetTag label={rep.disclaimer ?? "Test asset — not a real stock"} />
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

      {/* Role-Gated Testnet Admin Surface (Blueprint Section 3.11) */}
      <Card className="p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-[#0052FF]" />
            <h2 className="text-sm font-semibold">Testnet Admin Controls (Role-Gated Onchain)</h2>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-mono text-[var(--text-muted)]">
            <ShieldCheck className="w-3.5 h-3.5" />
            {isTestnetAdmin ? "Authorized Deployer Admin" : "Read-Only (Non-Admin Wallet)"}
          </span>
        </div>

        <TxFeedbackBanner state={txState} onReset={reset} />

        {!isConnected ? (
          <p className="text-xs text-[var(--text-secondary)]">
            Connect the Base Sepolia deployer admin wallet to access role-gated testnet mint
            controls. Ordinary users have read-only transparency access.
          </p>
        ) : !isTestnetAdmin ? (
          <p className="text-xs text-[var(--text-secondary)]">
            Connected wallet does not hold onchain <code className="font-mono">MINTER_ROLE</code>.
            Privileged testnet configuration is strictly restricted onchain via OpenZeppelin{" "}
            <code className="font-mono">AccessControl</code>.
          </p>
        ) : (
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
        )}
      </Card>
    </div>
  );
}
