"use client";

import { useMemo } from "react";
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

export function useProtocolActivity(userOnly: boolean) {
  const { address } = useAccount();
  const client = useBaseSepoliaClient();

  return useQuery({
    queryKey: ["merged", "activity", userOnly ? address : "all"],
    queryFn: () =>
      fetchProtocolActivity(client, {
        lookbackBlocks: 40_000n,
        user: userOnly && address ? address : undefined,
      }),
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

export function useRefreshProtocol() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ["merged"] });
}
