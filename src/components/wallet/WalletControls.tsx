"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  ChevronDown,
  Droplets,
  ExternalLink,
  Loader2,
  LogOut,
  Moon,
  PlusCircle,
  Sun,
  Wallet,
  X,
} from "lucide-react";
import { formatUnits } from "viem";
import { useAccount, useConnect, useDisconnect, useSwitchChain, type Connector } from "wagmi";
import { useTheme } from "@/components/providers/AppProviders";
import { Button } from "@/components/ui/Primitives";
import { BASE_SEPOLIA_CHAIN_ID, getAddressExplorerUrl } from "@/config/chains";
import { BASE_SEPOLIA_CONFIG } from "@/config/contracts";
import { useFaucetClaim, useWalletTokenBalances } from "@/hooks/useMergedData";
import { formatUsdc } from "@/lib/formatting/format";
import { shortenAddress } from "@/lib/utils";

function CoinbaseWalletIcon() {
  return (
    <svg viewBox="0 0 32 32" className="w-8 h-8 rounded-lg shrink-0" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#0052FF" />
      <circle cx="16" cy="16" r="9.5" fill="#FFFFFF" />
      <rect x="12.75" y="12.75" width="6.5" height="6.5" rx="1.6" fill="#0052FF" />
    </svg>
  );
}

function MetaMaskWalletIcon() {
  return (
    <svg viewBox="0 0 32 32" className="w-8 h-8 rounded-lg shrink-0" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#FFF4EC" />
      <path d="M24.8 6.5L17.4 12l1.4-3.3L24.8 6.5z" fill="#E17726" />
      <path d="M7.2 6.5l7.3 5.6-1.3-3.4L7.2 6.5z" fill="#E27625" />
      <path d="M22.2 21.2l-2 3 4.2 1.2 1.2-4.1-3.4-.1z" fill="#E27625" />
      <path d="M6.4 21.3l1.2 4.1 4.2-1.2-2-3-3.4.1z" fill="#E27625" />
      <path d="M11.6 15.1l-1.2 1.8 4.2.2-.1-4.5-2.9 2.5z" fill="#E27625" />
      <path d="M20.4 15.1l-3-2.6-.1 4.6 4.2-.2-1.1-1.8z" fill="#E27625" />
      <path d="M11.8 24.2l2.5-1.2-2.2-1.7-.3 2.9z" fill="#E27625" />
      <path d="M17.7 23l2.5 1.2-.3-2.9-2.2 1.7z" fill="#E27625" />
      <path d="M14.3 23l-.2-2.2 3.8 0-.2 2.2-1.7.8-1.7-.8z" fill="#D5BFB2" />
      <path d="M14.6 17.1l-2.6-.8 1.9-.9.7 1.7zM17.4 17.1l.7-1.7 1.9.9-2.6.8z" fill="#233447" />
    </svg>
  );
}

function BrowserWalletIcon() {
  return (
    <div className="w-8 h-8 rounded-lg bg-[#EBF1FF] dark:bg-[#172544] flex items-center justify-center shrink-0">
      <Wallet className="w-4 h-4 text-[#0047FF]" aria-hidden="true" />
    </div>
  );
}

function WalletConnectorIcon({ connector }: { connector: Connector }) {
  const name = connector.name.toLowerCase();
  const id = connector.id.toLowerCase();

  if (connector.icon) {
    return (
      <img
        src={connector.icon}
        alt={connector.name}
        width={32}
        height={32}
        className="w-8 h-8 rounded-lg object-contain shrink-0"
      />
    );
  }
  if (name.includes("coinbase") || id.includes("coinbase")) {
    return <CoinbaseWalletIcon />;
  }
  if (name.includes("metamask") || id.includes("metamask")) {
    return <MetaMaskWalletIcon />;
  }
  return <BrowserWalletIcon />;
}

function getConnectorLabel(connector: Connector): { title: string; subtitle: string } {
  const lower = connector.name.toLowerCase();
  if (lower.includes("coinbase")) {
    return { title: "Coinbase Wallet", subtitle: "Smart Wallet & Extension" };
  }
  if (lower.includes("metamask")) {
    return { title: "MetaMask", subtitle: "Browser Extension" };
  }
  if (lower === "injected") {
    return { title: "Browser Wallet", subtitle: "MetaMask, Rabby, or Injected" };
  }
  return { title: connector.name, subtitle: "Detected Wallet" };
}

export function WalletControls() {
  const { theme, toggleTheme } = useTheme();
  const { address, isConnected, chainId } = useAccount();
  const { connectors, connect, isPending, error } = useConnect();
  const { disconnect } = useDisconnect();
  const { switchChain } = useSwitchChain();
  const { data: balances } = useWalletTokenBalances();
  const faucet = useFaucetClaim();

  const [mounted, setMounted] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [eligibilityConfirmed, setEligibilityConfirmed] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [addingTokens, setAddingTokens] = useState(false);
  const [tokensAdded, setTokensAdded] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement | null>(null);

  const handleAddTokensToWallet = async () => {
    if (typeof window === "undefined") return;
    const eth = (window as unknown as { ethereum?: { request: (args: { method: string; params: unknown }) => Promise<unknown> } }).ethereum;
    if (!eth) return;
    setAddingTokens(true);
    setTokensAdded(false);
    try {
      const origin = window.location.origin;
      const faviconUrl = `${origin}/brand/favicon.png`;
      const tokens = [
        { address: BASE_SEPOLIA_CONFIG.contracts.usdc, symbol: "mUSDC", decimals: 6, image: faviconUrl },
        { address: BASE_SEPOLIA_CONFIG.mockMarkets.mAAPL, symbol: "mAAPL", decimals: 18, image: `${origin}/brand/mascots/mascot-aapl.png` },
        { address: BASE_SEPOLIA_CONFIG.mockMarkets.mNVDA, symbol: "mNVDA", decimals: 18, image: `${origin}/brand/mascots/mascot-nvda.png` },
        { address: BASE_SEPOLIA_CONFIG.mockMarkets.mMSFT, symbol: "mMSFT", decimals: 18, image: `${origin}/brand/mascots/mascot-msft.png` },
        { address: BASE_SEPOLIA_CONFIG.mockMarkets.mAMZN, symbol: "mAMZN", decimals: 18, image: `${origin}/brand/mascots/mascot-amzn.png` },
        { address: BASE_SEPOLIA_CONFIG.mockMarkets.mTSLA, symbol: "mTSLA", decimals: 18, image: `${origin}/brand/mascots/mascot-tsla.png` },
        { address: BASE_SEPOLIA_CONFIG.mockMarkets.mGOOGL, symbol: "mGOOGL", decimals: 18, image: `${origin}/brand/mascots/mascot-googl.png` },
      ];
      for (const token of tokens) {
        try {
          await eth.request({
            method: "wallet_watchAsset",
            params: { type: "ERC20", options: token },
          });
        } catch {
          // ignore if user dismisses one token
        }
      }
      setTokensAdded(true);
    } finally {
      setAddingTokens(false);
    }
  };

  useEffect(() => {
    setMounted(true);
    try {
      if (window.localStorage.getItem("merged:eligibility-non-us") === "true") {
        setEligibilityConfirmed(true);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (!accountMenuOpen) return;
    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAccountMenuOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [accountMenuOpen]);

  useEffect(() => {
    if (!modalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModalOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalOpen]);

  const connected = mounted && isConnected && Boolean(address);
  const wrongNetwork = connected && chainId !== BASE_SEPOLIA_CHAIN_ID;

  // Deduplicate generic "Injected" if specific EIP-6963 browser wallets are already discovered
  const visibleConnectors = (() => {
    const hasSpecificInjected = connectors.some(
      (c) => c.id !== "injected" && c.id !== "coinbaseWalletSDK" && c.type === "injected"
    );
    return connectors.filter((c) => !(hasSpecificInjected && c.id === "injected"));
  })();

  const modalPortal =
    mounted && typeof document !== "undefined"
      ? createPortal(
          <AnimatePresence>
            {modalOpen ? (
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-labelledby="wallet-modal-title"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#090C14]/55 backdrop-blur-md"
                onClick={() => setModalOpen(false)}
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.94, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 8 }}
                  transition={{ type: "spring", stiffness: 360, damping: 28 }}
                  className="w-full max-w-md rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-6 space-y-5 shadow-2xl"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <h2 id="wallet-modal-title" className="text-lg font-bold tracking-tight">
                        Connect Wallet
                      </h2>
                      <p className="text-xs text-[var(--text-secondary)]">
                        Choose a non-custodial wallet to connect on Base Sepolia.
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label="Close wallet dialog"
                      onClick={() => setModalOpen(false)}
                      className="p-1.5 rounded-xl text-[var(--text-secondary)] hover:text-[#0047FF] transition-colors cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <label className="flex items-start gap-2.5 p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] cursor-pointer text-xs text-[var(--text-secondary)] leading-relaxed">
                    <input
                      type="checkbox"
                      checked={eligibilityConfirmed}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setEligibilityConfirmed(checked);
                        try {
                          window.localStorage.setItem(
                            "merged:eligibility-non-us",
                            checked ? "true" : "false"
                          );
                        } catch {
                          // ignore storage errors
                        }
                      }}
                      className="mt-0.5 accent-[#0047FF] w-4 h-4 shrink-0 cursor-pointer"
                    />
                    <span>
                      I confirm I am not a US person and am accessing this Base Sepolia testnet
                      application from an eligible jurisdiction.
                    </span>
                  </label>

                  <div className="space-y-2.5">
                    {visibleConnectors.map((connector) => {
                      const meta = getConnectorLabel(connector);
                      return (
                        <button
                          key={connector.uid}
                          type="button"
                          disabled={isPending || !eligibilityConfirmed}
                          onClick={() => {
                            connect(
                              { connector, chainId: BASE_SEPOLIA_CHAIN_ID },
                              { onSuccess: () => setModalOpen(false) }
                            );
                          }}
                          className="w-full flex items-center justify-between gap-3 px-4 py-3.5 rounded-xl bg-[var(--bg-elevated)] hover:border-[#0047FF] border border-[var(--border-subtle)] text-left transition-all hover:-translate-y-0.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed disabled:hover:translate-y-0"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <WalletConnectorIcon connector={connector} />
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
                                {meta.title}
                              </p>
                              <p className="text-[11px] text-[var(--text-muted)] truncate">
                                {meta.subtitle}
                              </p>
                            </div>
                          </div>
                          <span className="text-[11px] font-medium text-[#0047FF] shrink-0">
                            {isPending ? "Connecting…" : "Connect"}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {error ? (
                    <p className="text-xs text-[var(--status-danger)] bg-[var(--status-danger-bg)] rounded-xl px-3.5 py-2.5">
                      {error.message.split("\n")[0]}
                    </p>
                  ) : null}

                  <p className="text-[11px] text-[var(--text-muted)] leading-relaxed pt-1 border-t border-[var(--border-subtle)]">
                    Connected to Base Sepolia. Never send mainnet assets to testnet contracts.
                  </p>
                </motion.div>
              </motion.div>
            ) : null}
          </AnimatePresence>,
          document.body
        )
      : null;

  return (
    <div className="flex items-center gap-2.5 relative shrink-0 whitespace-nowrap">
      {/* Theme Toggle */}
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={`Switch to ${mounted && theme === "dark" ? "light" : "dark"} mode`}
        className="p-2 rounded-xl bg-transparent text-[var(--text-secondary)] hover:text-[#0047FF] transition-colors cursor-pointer"
      >
        {mounted && theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
      </button>

      {/* Network Indicator */}
      {connected ? (
        wrongNetwork ? (
          <Button
            size="sm"
            variant="danger"
            onClick={() => switchChain({ chainId: BASE_SEPOLIA_CHAIN_ID })}
          >
            Wrong Network · Switch
          </Button>
        ) : (
          <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 text-[var(--text-secondary)]">
            <span className="w-2 h-2 rounded-full bg-[#0052FF]" aria-hidden="true" />
            Base Sepolia
          </span>
        )
      ) : (
        <span className="hidden md:inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 text-[var(--text-secondary)]">
          <span className="w-2 h-2 rounded-full bg-[#0052FF]" aria-hidden="true" />
          Base Sepolia
        </span>
      )}

      {/* Connect / Connected Wallet */}
      {connected && address ? (
        <div ref={accountMenuRef} className="relative">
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
            <div className="absolute right-0 mt-2 w-80 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] shadow-xl p-4 z-50 space-y-3 whitespace-normal">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  Connected Wallet
                </span>
                <a
                  href={getAddressExplorerUrl(address)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-[#0047FF] hover:underline"
                >
                  BaseScan
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <p className="font-mono text-xs text-[var(--text-primary)] break-all bg-[var(--bg-elevated)] rounded-xl px-3 py-2">
                {address}
              </p>

              <div className="space-y-1.5 text-xs border-t border-[var(--border-subtle)] pt-3 tabular-nums">
                <div className="flex justify-between">
                  <span className="text-[var(--text-secondary)]">Base Sepolia ETH</span>
                  <span>
                    {balances ? Number(formatUnits(balances.ethBalance, 18)).toFixed(4) : "--"} ETH
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-secondary)]">mUSDC</span>
                  <span>{balances ? formatUsdc(balances.usdcBalance) : "--"}</span>
                </div>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1 pt-1">
                  {[
                    { sym: "mAAPL", val: balances?.aapl.rawBalance },
                    { sym: "mNVDA", val: balances?.nvda.rawBalance },
                    { sym: "mMSFT", val: balances?.msft.rawBalance },
                    { sym: "mAMZN", val: balances?.amzn.rawBalance },
                    { sym: "mTSLA", val: balances?.tsla.rawBalance },
                    { sym: "mGOOGL", val: balances?.googl.rawBalance },
                  ].map((item) => (
                    <div key={item.sym} className="flex justify-between">
                      <span className="text-[var(--text-secondary)]">{item.sym}</span>
                      <span>
                        {item.val !== undefined ? Number(formatUnits(item.val, 18)).toFixed(2) : "--"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Wallet-Signed Base Sepolia Faucet */}
              <div className="border-t border-[var(--border-subtle)] pt-3 space-y-2">
                <Button
                  size="sm"
                  className="w-full justify-center"
                  disabled={faucet.claiming}
                  onClick={() => void faucet.claim()}
                >
                  {faucet.claiming ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      {faucet.phase === "confirming"
                        ? "Sign in wallet…"
                        : "Minting on Base Sepolia…"}
                    </>
                  ) : (
                    <>
                      <Droplets className="w-3.5 h-3.5" />
                      Mint Test Bundle (10k mUSDC + 6 Stocks)
                    </>
                  )}
                </Button>

                {faucet.result ? (
                  <div className="rounded-xl bg-[var(--status-healthy-bg)] border border-[var(--status-healthy)]/30 p-2.5 text-[11px] space-y-1">
                    <p className="font-medium text-[var(--status-healthy)] flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Minted 10,000 mUSDC + 50 of all 6 stocks
                    </p>
                    <a
                      href={faucet.result.explorerUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[#0047FF] hover:underline"
                    >
                      View transaction on BaseScan
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                ) : null}

                {faucet.error ? (
                  <p className="text-[11px] text-[var(--status-danger)]">{faucet.error}</p>
                ) : null}

                <button
                  type="button"
                  disabled={addingTokens}
                  onClick={() => void handleAddTokensToWallet()}
                  className="inline-flex items-center justify-center gap-1.5 w-full text-[11px] font-medium text-[var(--text-secondary)] hover:text-[#0047FF] pt-1 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  {tokensAdded
                    ? "Tokens added to wallet"
                    : addingTokens
                      ? "Prompting wallet…"
                      : "Add mUSDC & all 6 stock tokens to wallet"}
                </button>

                <a
                  href="https://www.alchemy.com/faucets/base-sepolia"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-1 w-full text-[11px] text-[var(--text-muted)] hover:text-[#0047FF] pt-0.5 transition-colors"
                >
                  Need Base Sepolia ETH for gas? Get free testnet ETH
                  <ExternalLink className="w-3 h-3" />
                </a>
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

      {modalPortal}
    </div>
  );
}
