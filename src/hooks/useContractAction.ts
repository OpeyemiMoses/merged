"use client";

import { useState } from "react";
import { BaseError, ContractFunctionRevertedError, decodeErrorResult, type Hex } from "viem";
import { useAccount, useSendTransaction } from "wagmi";
import type { TxFeedbackState } from "@/components/ui/Primitives";
import { BASE_SEPOLIA_CHAIN_ID } from "@/config/chains";
import {
  CollateralVaultAbi,
  LendingPoolAbi,
  LiquidationEngineAbi,
  MarketRegistryAbi,
  MergedRepayAgentAbi,
  MergedTestnetFaucetAbi,
  MockB20TokenAbi,
  MockUSDCAbi,
  OracleAdapterAbi,
  PositionManagerAbi,
  SupplyVaultAbi,
} from "@/lib/contracts/abis";
import { appendBuilderCodeSuffix } from "@/lib/contracts/builderCode";
import type { PreparedTransaction } from "@/lib/contracts/transactionService";
import { useBaseSepoliaClient, useRefreshProtocol } from "./useMergedData";

const ALL_ERROR_ABIS = [
  ...PositionManagerAbi,
  ...LendingPoolAbi,
  ...SupplyVaultAbi,
  ...CollateralVaultAbi,
  ...LiquidationEngineAbi,
  ...OracleAdapterAbi,
  ...MarketRegistryAbi,
  ...MergedRepayAgentAbi,
  ...MergedTestnetFaucetAbi,
  ...MockB20TokenAbi,
  ...MockUSDCAbi,
] as const;

function formatFriendlyErrorName(errorName: string, args?: readonly unknown[]): string {
  switch (errorName) {
    case "CooldownActive": {
      const secs = args?.[0] !== undefined ? Number(args[0]) : 60;
      return `Faucet cooldown active. Please wait ${secs}s before minting again.`;
    }
    case "InsufficientHealthFactor":
    case "UnhealthyPosition":
      return "This action would lower your Health Factor below the safe borrowing threshold.";
    case "InsufficientLiquidity":
    case "InsufficientFreeLiquidity":
      return "Not enough free USDC liquidity in this pool right now.";
    case "OracleInvalid":
    case "StalePrice":
    case "SequencerDown":
      return "Price feed is currently unavailable or paused. Borrowing is temporarily disabled.";
    case "MarketPaused":
    case "BorrowPaused":
    case "WithdrawPaused":
      return "This market action is currently paused.";
    case "BorrowCapExceeded":
      return "This market has reached its current borrow cap.";
    case "SupplyCapExceeded":
      return "This vault has reached its current supply cap.";
    case "PositionHealthy":
    case "PositionNotLiquidatable":
      return "This position is healthy and cannot be liquidated.";
    case "CloseFactorExceeded":
      return "Liquidation amount exceeds the maximum close factor allowed in one step.";
    case "SlippageExceeded":
    case "InsufficientCollateralSeized":
      return "Collateral seized fell below your minimum slippage limit.";
    case "AssetNotAllowlisted":
    case "UnsupportedCollateral":
      return "This collateral token is not enabled for this market.";
    case "ZeroAmount":
      return "Enter an amount greater than zero.";
    case "NoDebt":
    case "NoDebtToRepay":
      return "This position currently has zero debt to repay.";
    case "PolicyDisabled":
      return "Auto-Repay Guard is currently disabled for this market.";
    case "InvalidPolicyParams":
      return "Trigger Health Factor must be at least 1.05 and below the Target Health Factor.";
    case "PositionAboveTrigger":
      return "Position is currently healthy above its Auto-Repay trigger threshold.";
    case "UnauthorizedExecutor":
      return "Only the borrower or their authorized delegate can run manual agent repayments.";
    case "InsufficientAllowanceOrBalance":
      return "Not enough wallet mUSDC balance or Agent spending allowance to execute repayment.";
    case "InvalidTargetHealthFactor":
      return "Target Health Factor must be higher than your current Health Factor and above 1.00.";
    case "OracleInvalidForTargetCalculation":
      return "Price feed is paused or stale; use a fixed amount or Full Repay instead.";
    case "ERC20InsufficientAllowance":
      return "Token allowance is too low. Approve spending first.";
    case "ERC20InsufficientBalance":
      return "Insufficient token balance in your wallet.";
    case "TransfersArePaused":
    case "TransferBlockedForAddress":
      return "Token transfers are currently restricted for this address.";
    default:
      return `Transaction rejected by contract (${errorName}).`;
  }
}

function extractRevertData(err: unknown): Hex | null {
  if (!err || typeof err !== "object") return null;
  const candidate = err as { data?: unknown; cause?: unknown };
  if (typeof candidate.data === "string" && candidate.data.startsWith("0x") && candidate.data.length >= 10) {
    return candidate.data as Hex;
  }
  if (candidate.cause) return extractRevertData(candidate.cause);
  return null;
}

export function decodeProtocolError(err: unknown): string {
  if (err instanceof BaseError) {
    const revertErr = err.walk((e) => e instanceof ContractFunctionRevertedError);
    if (revertErr instanceof ContractFunctionRevertedError && revertErr.data?.errorName) {
      return formatFriendlyErrorName(revertErr.data.errorName, revertErr.data.args);
    }
  }

  const rawData = extractRevertData(err);
  if (rawData) {
    try {
      const decoded = decodeErrorResult({ abi: ALL_ERROR_ABIS, data: rawData });
      return formatFriendlyErrorName(decoded.errorName, decoded.args);
    } catch {
      // fall through to message matching
    }
  }

  const rawMsg = err instanceof Error ? err.message : String(err ?? "");
  const lower = rawMsg.toLowerCase();

  if (lower.includes("user rejected") || lower.includes("user denied") || lower.includes("rejected the request")) {
    return "Transaction cancelled in your wallet.";
  }
  if (lower.includes("insufficient funds for gas") || lower.includes("insufficient funds for transfer")) {
    return "Not enough Base Sepolia ETH in your wallet to pay network gas.";
  }
  if (lower.includes("nonce too low")) {
    return "Wallet nonce was out of sync. Please try submitting again.";
  }
  if (lower.includes("cooldownactive")) {
    return "Faucet cooldown active. Please wait a minute before minting again.";
  }

  const firstLine = rawMsg.split("\n")[0]?.trim();
  return firstLine || "Transaction failed. Please verify balances and try again.";
}

export function useContractAction() {
  const { address, isConnected, chainId } = useAccount();
  const { sendTransactionAsync } = useSendTransaction();
  const client = useBaseSepoliaClient();
  const refreshProtocol = useRefreshProtocol();

  const [txState, setTxState] = useState<TxFeedbackState>({ status: "idle" });

  const execute = async (prepared: PreparedTransaction): Promise<boolean> => {
    if (!isConnected || !address) {
      setTxState({ status: "error", error: "Connect a Base Sepolia wallet first." });
      return false;
    }
    if (chainId !== BASE_SEPOLIA_CHAIN_ID) {
      setTxState({
        status: "error",
        error: "Switch your wallet to Base Sepolia before submitting.",
      });
      return false;
    }

    const attributedData = appendBuilderCodeSuffix(prepared.data);

    try {
      // Pre-simulate onchain to catch revert errors cleanly before opening the wallet popup
      try {
        await client.estimateGas({
          account: address,
          to: prepared.to,
          data: attributedData,
        });
      } catch (simErr) {
        setTxState({
          status: "error",
          label: prepared.description,
          error: decodeProtocolError(simErr),
        });
        return false;
      }

      // Let the connected wallet (OKX, MetaMask, Coinbase) compute native Base Sepolia gas fees
      setTxState({ status: "confirming", label: prepared.description });
      const hash = await sendTransactionAsync({
        chainId: BASE_SEPOLIA_CHAIN_ID,
        to: prepared.to,
        data: attributedData,
      });

      setTxState({ status: "pending", label: prepared.description, txHash: hash });
      const receipt = await client.waitForTransactionReceipt({ hash });

      if (receipt.status !== "success") {
        setTxState({
          status: "error",
          label: prepared.description,
          txHash: hash,
          error: "Transaction reverted onchain. Verify balances, price feed status, and health limits.",
        });
        return false;
      }

      setTxState({ status: "success", label: prepared.description, txHash: hash });
      await refreshProtocol();
      return true;
    } catch (err) {
      setTxState({
        status: "error",
        label: prepared.description,
        error: decodeProtocolError(err),
      });
      return false;
    }
  };

  const reset = () => setTxState({ status: "idle" });

  return {
    txState,
    execute,
    reset,
    busy: txState.status === "confirming" || txState.status === "pending",
  };
}
