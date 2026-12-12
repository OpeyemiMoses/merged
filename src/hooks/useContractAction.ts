"use client";

import { useState } from "react";
import { useAccount, useSendTransaction } from "wagmi";
import type { TxFeedbackState } from "@/components/ui/Primitives";
import { BASE_SEPOLIA_CHAIN_ID } from "@/config/chains";
import type { PreparedTransaction } from "@/lib/contracts/transactionService";
import { useBaseSepoliaClient, useRefreshProtocol } from "./useMergedData";

export function useContractAction() {
  const { isConnected, chainId } = useAccount();
  const { sendTransactionAsync } = useSendTransaction();
  const client = useBaseSepoliaClient();
  const refreshProtocol = useRefreshProtocol();

  const [txState, setTxState] = useState<TxFeedbackState>({ status: "idle" });

  const execute = async (prepared: PreparedTransaction): Promise<boolean> => {
    if (!isConnected) {
      setTxState({ status: "error", error: "Connect a Base Sepolia wallet first." });
      return false;
    }
    if (chainId !== BASE_SEPOLIA_CHAIN_ID) {
      setTxState({
        status: "error",
        error: `Switch wallet to Base Sepolia (${BASE_SEPOLIA_CHAIN_ID}) before submitting.`,
      });
      return false;
    }

    try {
      setTxState({ status: "confirming", label: prepared.description });
      const hash = await sendTransactionAsync({
        chainId: BASE_SEPOLIA_CHAIN_ID,
        to: prepared.to,
        data: prepared.data,
      });

      setTxState({ status: "pending", label: prepared.description, txHash: hash });
      const receipt = await client.waitForTransactionReceipt({ hash });

      if (receipt.status !== "success") {
        setTxState({
          status: "error",
          label: prepared.description,
          txHash: hash,
          error: "Transaction reverted onchain. Verify balances, oracle freshness, and health limits.",
        });
        return false;
      }

      setTxState({ status: "success", label: prepared.description, txHash: hash });
      await refreshProtocol();
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Transaction rejected or failed.";
      setTxState({
        status: "error",
        label: prepared.description,
        error: msg.split("\n")[0] ?? msg,
      });
      return false;
    }
  };

  const reset = () => setTxState({ status: "idle" });

  return { txState, execute, reset, busy: txState.status === "confirming" || txState.status === "pending" };
}
