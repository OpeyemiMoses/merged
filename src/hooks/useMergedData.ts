"use client";

import { useCallback, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { Address, Hex } from "viem";
import { useAccount, useSwitchChain, useWriteContract } from "wagmi";
import { BASE_SEPOLIA_CHAIN_ID, createBaseSepoliaPublicClient, getTxExplorerUrl } from "@/config/chains";
import { BASE_SEPOLIA_CONFIG } from "@/config/contracts";
import { BASE_SEPOLIA_MARKETS } from "@/config/markets";
import { readB20UserBalance } from "@/lib/b20/b20Adapter";
import { verifyAllowlistedAssets } from "@/lib/b20/stockDiscovery";
import { IB20TokenAbi, MergedRepayAgentAbi, MergedTestnetFaucetAbi } from "@/lib/contracts/abis";
import {
  readAllMarketSnapshots,
  readProtocolTransparencySnapshot,
  readSupplierPosition,
  readUserPosition,
} from "@/lib/contracts/protocolReader";
import { fetchProtocolActivity } from "@/lib/indexer/marketIndexer";
import { decodeProtocolError } from "./useContractAction";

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
      const [ethBalance, usdcBalance, aaplBal, nvdaBal, msftBal, amznBal, tslaBal, googlBal] =
        await Promise.all([
          client.getBalance({ address }),
          client.readContract({
            address: BASE_SEPOLIA_CONFIG.contracts.usdc,
            abi: IB20TokenAbi,
            functionName: "balanceOf",
            args: [address],
          }),
          readB20UserBalance(client, BASE_SEPOLIA_CONFIG.mockMarkets.mAAPL, address),
          readB20UserBalance(client, BASE_SEPOLIA_CONFIG.mockMarkets.mNVDA, address),
          readB20UserBalance(client, BASE_SEPOLIA_CONFIG.mockMarkets.mMSFT, address),
          readB20UserBalance(client, BASE_SEPOLIA_CONFIG.mockMarkets.mAMZN, address),
          readB20UserBalance(client, BASE_SEPOLIA_CONFIG.mockMarkets.mTSLA, address),
          readB20UserBalance(client, BASE_SEPOLIA_CONFIG.mockMarkets.mGOOGL, address),
        ]);
      const byAddress: Record<string, typeof aaplBal> = {
        [BASE_SEPOLIA_CONFIG.mockMarkets.mAAPL.toLowerCase()]: aaplBal,
        [BASE_SEPOLIA_CONFIG.mockMarkets.mNVDA.toLowerCase()]: nvdaBal,
        [BASE_SEPOLIA_CONFIG.mockMarkets.mMSFT.toLowerCase()]: msftBal,
        [BASE_SEPOLIA_CONFIG.mockMarkets.mAMZN.toLowerCase()]: amznBal,
        [BASE_SEPOLIA_CONFIG.mockMarkets.mTSLA.toLowerCase()]: tslaBal,
        [BASE_SEPOLIA_CONFIG.mockMarkets.mGOOGL.toLowerCase()]: googlBal,
      };
      return {
        ethBalance,
        usdcBalance,
        aapl: aaplBal,
        nvda: nvdaBal,
        msft: msftBal,
        amzn: amznBal,
        tsla: tslaBal,
        googl: googlBal,
        byAddress,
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
  txHash: Hex;
  explorerUrl: string;
}

/**
 * Wallet-signed Base Sepolia testnet faucet hook.
 * Prompts the connected wallet to sign MergedTestnetFaucet.claimBundle() directly onchain.
 */
export function useFaucetClaim() {
  const { address, isConnected, chainId } = useAccount();
  const { writeContractAsync } = useWriteContract();
  const { switchChainAsync } = useSwitchChain();
  const client = useBaseSepoliaClient();
  const queryClient = useQueryClient();

  const [claiming, setClaiming] = useState(false);
  const [phase, setPhase] = useState<"idle" | "confirming" | "pending">("idle");
  const [result, setResult] = useState<FaucetClaimResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const claim = useCallback(async () => {
    if (!isConnected || !address) {
      setError("Connect your wallet first.");
      return false;
    }

    setClaiming(true);
    setError(null);
    setResult(null);

    try {
      if (chainId !== BASE_SEPOLIA_CHAIN_ID) {
        await switchChainAsync({ chainId: BASE_SEPOLIA_CHAIN_ID });
      }

      // Check onchain cooldown before prompting wallet
      const waitSec = await client.readContract({
        address: BASE_SEPOLIA_CONFIG.contracts.faucet,
        abi: MergedTestnetFaucetAbi,
        functionName: "secondsUntilNextClaim",
        args: [address],
      });
      if (waitSec > 0n) {
        setError(`Faucet cooldown active. Please wait ${waitSec.toString()}s before minting again.`);
        return false;
      }

      setPhase("confirming");
      const hash = await writeContractAsync({
        chainId: BASE_SEPOLIA_CHAIN_ID,
        address: BASE_SEPOLIA_CONFIG.contracts.faucet,
        abi: MergedTestnetFaucetAbi,
        functionName: "claimBundle",
      });

      setPhase("pending");
      const receipt = await client.waitForTransactionReceipt({ hash });
      if (receipt.status !== "success") {
        setError("Mint transaction reverted onchain.");
        return false;
      }

      setResult({
        ok: true,
        txHash: hash,
        explorerUrl: getTxExplorerUrl(hash),
      });
      await queryClient.invalidateQueries({ queryKey: ["merged"] });
      return true;
    } catch (err) {
      setError(decodeProtocolError(err));
      return false;
    } finally {
      setClaiming(false);
      setPhase("idle");
    }
  }, [address, isConnected, chainId, client, writeContractAsync, switchChainAsync, queryClient]);

  const reset = useCallback(() => {
    setResult(null);
    setError(null);
  }, []);

  return { claim, claiming, phase, result, error, reset };
}

export interface AgentMarketPolicySnapshot {
  marketId: Hex;
  marketKey: string;
  marketName: string;
  enabled: boolean;
  triggerHealthFactorWad: bigint;
  targetHealthFactorWad: bigint;
  maxRepayPerTx: bigint;
  cooldownSeconds: bigint;
  repayFullOnTrigger: boolean;
  lastExecutedAt: bigint;
  totalRepaidByAgent: bigint;
  executionCount: bigint;
  preview: {
    eligible: boolean;
    statusCode: number;
    currentHealthFactorWad: bigint;
    recommendedRepayAssets: bigint;
    projectedHealthFactorWad: bigint;
  };
}

export interface AgentAccountSnapshot {
  borrower: Address;
  authorizedDelegate: Address;
  usdcAllowanceToAgent: bigint;
  usdcWalletBalance: bigint;
  policies: AgentMarketPolicySnapshot[];
}

export function useAgentState(targetBorrower?: Address) {
  const { address } = useAccount();
  const borrower = targetBorrower ?? address;
  const client = useBaseSepoliaClient();

  return useQuery<AgentAccountSnapshot | null>({
    queryKey: ["merged", "repayAgent", borrower],
    enabled: Boolean(borrower),
    queryFn: async () => {
      if (!borrower) return null;
      const agentAddr = BASE_SEPOLIA_CONFIG.contracts.repayAgent;

      const [authorizedDelegate, usdcAllowanceToAgent, usdcWalletBalance, ...perMarket] =
        await Promise.all([
          client.readContract({
            address: agentAddr,
            abi: MergedRepayAgentAbi,
            functionName: "authorizedDelegate",
            args: [borrower],
          }),
          client.readContract({
            address: BASE_SEPOLIA_CONFIG.contracts.usdc,
            abi: IB20TokenAbi,
            functionName: "allowance",
            args: [borrower, agentAddr],
          }),
          client.readContract({
            address: BASE_SEPOLIA_CONFIG.contracts.usdc,
            abi: IB20TokenAbi,
            functionName: "balanceOf",
            args: [borrower],
          }),
          ...BASE_SEPOLIA_MARKETS.map(async (m) => {
            const [policy, preview] = await Promise.all([
              client.readContract({
                address: agentAddr,
                abi: MergedRepayAgentAbi,
                functionName: "getPolicy",
                args: [m.id, borrower],
              }),
              client.readContract({
                address: agentAddr,
                abi: MergedRepayAgentAbi,
                functionName: "previewAutoRepay",
                args: [m.id, borrower],
              }),
            ]);
            return {
              marketId: m.id,
              marketKey: m.key,
              marketName: m.name,
              enabled: policy.enabled,
              triggerHealthFactorWad: policy.triggerHealthFactorWad,
              targetHealthFactorWad: policy.targetHealthFactorWad,
              maxRepayPerTx: policy.maxRepayPerTx,
              cooldownSeconds: policy.cooldownSeconds,
              repayFullOnTrigger: policy.repayFullOnTrigger,
              lastExecutedAt: policy.lastExecutedAt,
              totalRepaidByAgent: policy.totalRepaidByAgent,
              executionCount: policy.executionCount,
              preview: {
                eligible: preview[0],
                statusCode: Number(preview[1]),
                currentHealthFactorWad: preview[2],
                recommendedRepayAssets: preview[3],
                projectedHealthFactorWad: preview[4],
              },
            };
          }),
        ]);

      return {
        borrower,
        authorizedDelegate,
        usdcAllowanceToAgent,
        usdcWalletBalance,
        policies: perMarket,
      };
    },
    refetchInterval: 15_000,
  });
}

export function useRefreshProtocol() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ["merged"] });
}
