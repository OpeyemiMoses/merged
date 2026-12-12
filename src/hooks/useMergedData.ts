"use client";

import { useCallback, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { Address, Hex } from "viem";
import { useAccount } from "wagmi";
import { createBaseSepoliaPublicClient } from "@/config/chains";
import { BASE_SEPOLIA_CONFIG } from "@/config/contracts";
import { BASE_SEPOLIA_MARKETS } from "@/config/markets";
import { readB20UserBalance } from "@/lib/b20/b20Adapter";
import { verifyAllowlistedAssets } from "@/lib/b20/stockDiscovery";
import { IB20TokenAbi } from "@/lib/contracts/abis";
import {
  readAllMarketSnapshots,
  readProtocolTransparencySnapshot,
  readSupplierPosition,
  readUserPosition,
} from "@/lib/contracts/protocolReader";
import { fetchProtocolActivity } from "@/lib/indexer/marketIndexer";

export function useBaseSepoliaClient() {
  return useMemo(() => createBaseSepoliaPublicClient(), []);
}

export function useMarkets() {
  const client = useBaseSepoliaClient();
  return useQuery({
    queryKey: ["merged", "markets"],
    queryFn: () => readAllMarketSnapshots(client),
    refetchInterval: 20_000,
  });
}

export function useUserPositions(overrideAddress?: Address) {
  const { address: connected } = useAccount();
  const user = overrideAddress ?? connected;
  const client = useBaseSepoliaClient();

  return useQuery({
    queryKey: ["merged", "positions", user],
    enabled: Boolean(user),
    queryFn: async () => {
      if (!user) return [];
      return Promise.all(BASE_SEPOLIA_MARKETS.map((m) => readUserPosition(client, m.id, user)));
    },
    refetchInterval: 20_000,
  });
}

export function useUserPosition(marketId: Hex | undefined) {
  const { address } = useAccount();
  const client = useBaseSepoliaClient();

  return useQuery({
    queryKey: ["merged", "position", marketId, address],
    enabled: Boolean(address && marketId),
    queryFn: async () => readUserPosition(client, marketId!, address!),
    refetchInterval: 15_000,
  });
}

export function useSupplierPositions(overrideAddress?: Address) {
  const { address: connected } = useAccount();
  const user = overrideAddress ?? connected;
  const client = useBaseSepoliaClient();

  return useQuery({
    queryKey: ["merged", "supplierPositions", user],
    enabled: Boolean(user),
    queryFn: async () => {
      if (!user) return [];
      return Promise.all(BASE_SEPOLIA_MARKETS.map((m) => readSupplierPosition(client, m.id, user)));
    },
    refetchInterval: 20_000,
  });
}

export function useWalletTokenBalances() {
  const { address } = useAccount();
  const client = useBaseSepoliaClient();

  return useQuery({
    queryKey: ["merged", "walletBalances", address],
    enabled: Boolean(address),
    queryFn: async () => {
      if (!address) return null;
      const [ethBalance, usdcBalance, aaplBal, nvdaBal] = await Promise.all([
        client.getBalance({ address }),
        client.readContract({
          address: BASE_SEPOLIA_CONFIG.contracts.usdc,
          abi: IB20TokenAbi,
          functionName: "balanceOf",
          args: [address],
        }),
        readB20UserBalance(client, BASE_SEPOLIA_CONFIG.mockMarkets.mAAPL, address),
        readB20UserBalance(client, BASE_SEPOLIA_CONFIG.mockMarkets.mNVDA, address),
      ]);
      return {
        ethBalance,
        usdcBalance,
        aapl: aaplBal,
        nvda: nvdaBal,
      };
    },
    refetchInterval: 15_000,
  });
}

export function useProtocolActivity() {
  const { address } = useAccount();
  const client = useBaseSepoliaClient();

  return useQuery({
    queryKey: ["merged", "activity", address],
    enabled: Boolean(address),
    queryFn: async () => {
      if (!address) return [];
      return fetchProtocolActivity(client, {
        user: address,
      });
    },
    refetchInterval: 30_000,
  });
}

export function useProtocolTransparency() {
  const client = useBaseSepoliaClient();
  return useQuery({
    queryKey: ["merged", "transparency"],
    queryFn: async () => {
      const [transparency, assetReports] = await Promise.all([
        readProtocolTransparencySnapshot(client),
        verifyAllowlistedAssets(client),
      ]);
      return { transparency, assetReports };
    },
    refetchInterval: 30_000,
  });
}

export function useTokenAllowance(tokenAddress?: Address, spender?: Address) {
  const { address } = useAccount();
  const client = useBaseSepoliaClient();

  return useQuery({
    queryKey: ["merged", "allowance", tokenAddress, spender, address],
    enabled: Boolean(address && tokenAddress && spender),
    queryFn: async () => {
      if (!address || !tokenAddress || !spender) return 0n;
      return client.readContract({
        address: tokenAddress,
        abi: IB20TokenAbi,
        functionName: "allowance",
        args: [address, spender],
      });
    },
    refetchInterval: 15_000,
  });
}

export interface FaucetClaimResult {
  ok: boolean;
  recipient: string;
  minted: {
    mUSDC: string;
    mAAPL: string;
    mNVDA: string;
  };
  transactions: {
    mUSDC: { hash: string; explorerUrl: string };
    mAAPL: { hash: string; explorerUrl: string };
    mNVDA: { hash: string; explorerUrl: string };
  };
}

export function useFaucetClaim() {
  const { address } = useAccount();
  const queryClient = useQueryClient();
  const [claiming, setClaiming] = useState(false);
  const [result, setResult] = useState<FaucetClaimResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const claim = useCallback(async () => {
    if (!address) {
      setError("Connect your wallet first.");
      return false;
    }
    setClaiming(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/faucet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address }),
      });
      const data = (await res.json()) as FaucetClaimResult & { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Failed to mint testnet tokens.");
        return false;
      }
      setResult(data);
      await queryClient.invalidateQueries({ queryKey: ["merged"] });
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error while requesting tokens.");
      return false;
    } finally {
      setClaiming(false);
    }
  }, [address, queryClient]);

  const reset = useCallback(() => {
    setResult(null);
    setError(null);
  }, []);

  return { claim, claiming, result, error, reset };
}

export function useRefreshProtocol() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ["merged"] });
}
