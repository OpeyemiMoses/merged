"use client";

import React, { useState } from "react";
import { ChevronDown, ExternalLink, LogOut, Moon, Sun, Wallet, X } from "lucide-react";
import { formatUnits } from "viem";
import { useAccount, useConnect, useDisconnect, useSwitchChain } from "wagmi";
import { useTheme } from "@/components/providers/AppProviders";
import { Button } from "@/components/ui/Primitives";
import { BASE_SEPOLIA_CHAIN_ID, getAddressExplorerUrl } from "@/config/chains";
import { useWalletTokenBalances } from "@/hooks/useMergedData";
import { formatUsdc } from "@/lib/formatting/format";
import { shortenAddress } from "@/lib/utils";

export function WalletControls() {
  const { theme, toggleTheme } = useTheme();
  const { address, isConnected, chainId } = useAccount();
  const { connectors, connect, isPending, error } = useConnect();
  const { disconnect } = useDisconnect();
  const { switchChain } = useSwitchChain();
  const { data: balances } = useWalletTokenBalances();

  const [modalOpen, setModalOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  const wrongNetwork = isConnected && chainId !== BASE_SEPOLIA_CHAIN_ID;

  return (
    <div className="flex items-center gap-2 relative">
      {/* Theme Toggle */}
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
        className="p-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
      >
        {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
      </button>

      {/* Network Indicator */}
      {isConnected ? (
        wrongNetwork ? (
          <Button
            size="sm"
            variant="danger"
            onClick={() => switchChain({ chainId: BASE_SEPOLIA_CHAIN_ID })}
          >
            Wrong Network · Switch
          </Button>
        ) : (
          <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
            <span className="w-2 h-2 rounded-full bg-[#0052FF]" aria-hidden="true" />
            Base Sepolia
          </span>
        )
      ) : (
        <span className="hidden md:inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
          <span className="w-2 h-2 rounded-full bg-[#0052FF]" aria-hidden="true" />
          Base Sepolia
        </span>
      )}

      {/* Connect / Connected Wallet */}
      {isConnected && address ? (
        <div className="relative">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setAccountMenuOpen((o) => !o)}
            aria-expanded={accountMenuOpen}
          >
            <Wallet className="w-3.5 h-3.5 text-[#0052FF]" aria-hidden="true" />
            <span className="font-mono">{shortenAddress(address)}</span>
            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
          </Button>

          {accountMenuOpen ? (
            <div className="absolute right-0 mt-2 w-72 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] shadow-xl p-4 z-50 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  Connected Wallet
                </span>
                <a
                  href={getAddressExplorerUrl(address)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-[#3B82F6] hover:underline"
                >
                  BaseScan
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <p className="font-mono text-xs text-[var(--text-primary)] break-all bg-[var(--bg-elevated)] rounded-lg px-2.5 py-2">
                {address}
              </p>

              <div className="space-y-1.5 text-xs border-t border-[var(--border-subtle)] pt-3 tabular-nums">
                <div className="flex justify-between">
                  <span className="text-[var(--text-secondary)]">Base Sepolia ETH</span>
                  <span>
                    {balances ? Number(formatUnits(balances.ethBalance, 18)).toFixed(4) : "—"} ETH
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-secondary)]">Mock USDC (mUSDC)</span>
                  <span>{balances ? formatUsdc(balances.usdcBalance) : "—"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-secondary)]">Mock B20 mAAPL</span>
                  <span>
                    {balances ? Number(formatUnits(balances.aapl.rawBalance, 18)).toFixed(2) : "—"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-secondary)]">Mock B20 mNVDA</span>
                  <span>
                    {balances ? Number(formatUnits(balances.nvda.rawBalance, 18)).toFixed(2) : "—"}
                  </span>
                </div>
              </div>

              <Button
                size="sm"
                variant="ghost"
                className="w-full justify-center text-[var(--status-danger)] hover:text-[var(--status-danger)]"
                onClick={() => {
                  disconnect();
                  setAccountMenuOpen(false);
                }}
              >
                <LogOut className="w-3.5 h-3.5" />
                Disconnect
              </Button>
            </div>
          ) : null}
        </div>
      ) : (
        <Button size="sm" onClick={() => setModalOpen(true)}>
          <Wallet className="w-3.5 h-3.5" aria-hidden="true" />
          Connect Wallet
        </Button>
      )}

      {/* Wallet Connection Dialog */}
      {modalOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="wallet-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 id="wallet-modal-title" className="text-base font-semibold">
                  Connect to Base Sepolia
                </h2>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  Non-custodial wallet connection · Chain ID 84532
                </p>
              </div>
              <button
                type="button"
                aria-label="Close wallet dialog"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              {connectors.map((connector) => (
                <button
                  key={connector.uid}
                  type="button"
                  disabled={isPending}
                  onClick={() => {
                    connect(
                      { connector, chainId: BASE_SEPOLIA_CHAIN_ID },
                      { onSuccess: () => setModalOpen(false) }
                    );
                  }}
                  className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-[var(--bg-elevated)] hover:border-[#0052FF] border border-[var(--border-subtle)] text-sm font-medium transition-colors cursor-pointer"
                >
                  <span>{connector.name}</span>
                  <span className="text-xs text-[var(--text-secondary)]">Base Sepolia</span>
                </button>
              ))}
            </div>

            {error ? (
              <p className="text-xs text-[var(--status-danger)]">{error.message}</p>
            ) : null}

            <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
              Hackathon testnet prototype on Base Sepolia. Unaudited contracts — never send mainnet
              assets. Not offered to US users.
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
