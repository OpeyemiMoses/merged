import type { Hex } from "viem";
import { BASE_SEPOLIA_MARKETS } from "@/config/markets";
import { formatHealthFactor, formatUsdc } from "@/lib/formatting/format";
import { MAX_UINT256, WAD } from "@/lib/risk/riskEngine";
import type { UserPositionSnapshot } from "@/types/protocol";

export type AgentPlannedAction =
  | {
      kind: "STATUS";
      summary: string;
      details: string[];
    }
  | {
      kind: "REPAY_AMOUNT";
      marketId: Hex;
      marketName: string;
      amountUsdc: bigint;
      repayAll: boolean;
      summary: string;
      details: string[];
    }
  | {
      kind: "REPAY_TARGET_HF";
      marketId: Hex;
      marketName: string;
      targetHealthFactorWad: bigint;
      estimatedRepayUsdc: bigint;
      summary: string;
      details: string[];
    }
  | {
      kind: "SET_GUARD";
      marketId: Hex;
      marketName: string;
      triggerHealthFactorWad: bigint;
      targetHealthFactorWad: bigint;
      maxRepayPerTx: bigint;
      cooldownSeconds: bigint;
      repayFullOnTrigger: boolean;
      summary: string;
      details: string[];
    }
  | {
      kind: "DISABLE_GUARD";
      marketId: Hex;
      marketName: string;
      summary: string;
      details: string[];
    };

function pickTargetMarket(
  inputLower: string,
  positions: UserPositionSnapshot[],
  preferredMarketId?: Hex
): { marketId: Hex; marketName: string; position?: UserPositionSnapshot } {
  const byTicker = (needle: string) =>
    BASE_SEPOLIA_MARKETS.find((m) => m.key.includes(needle) || m.name.toLowerCase().includes(needle));

  let chosen =
    inputLower.includes("aapl") || inputLower.includes("apple")
      ? byTicker("aapl")
      : inputLower.includes("nvda") || inputLower.includes("nvidia")
        ? byTicker("nvda")
        : inputLower.includes("msft") || inputLower.includes("microsoft")
          ? byTicker("msft")
          : inputLower.includes("amzn") || inputLower.includes("amazon")
            ? byTicker("amzn")
            : inputLower.includes("tsla") || inputLower.includes("tesla")
              ? byTicker("tsla")
              : inputLower.includes("googl") ||
                  inputLower.includes("goog") ||
                  inputLower.includes("google") ||
                  inputLower.includes("alphabet")
                ? byTicker("googl")
                : inputLower.includes("portfolio") || inputLower.includes("unified")
                  ? byTicker("portfolio")
                  : undefined;

  if (!chosen) {
    // Prefer an active position with debt (lowest health factor first for safety)
    const debtPositions = positions
      .filter((p) => p.debtAssets > 0n)
      .sort((a, b) => (a.healthFactorWad < b.healthFactorWad ? -1 : 1));
    if (debtPositions.length > 0) {
      chosen = BASE_SEPOLIA_MARKETS.find((m) => m.id === debtPositions[0]!.marketId);
    }
  }

  if (!chosen && preferredMarketId) {
    chosen = BASE_SEPOLIA_MARKETS.find((m) => m.id === preferredMarketId);
  }

  const finalMarket = chosen ?? BASE_SEPOLIA_MARKETS[0]!;
  const position = positions.find((p) => p.marketId === finalMarket.id);
  return { marketId: finalMarket.id, marketName: finalMarket.name, position };
}

function parseWadDecimal(numStr: string): bigint {
  const parsed = Number(numStr);
  if (!Number.isFinite(parsed) || parsed <= 0) return 0n;
  return BigInt(Math.round(parsed * 1000)) * 10n ** 15n;
}

/**
 * Computes USDC needed to raise Health Factor to targetHealthFactorWad, matching
 * MergedRepayAgent._computeRepayForTargetHF rounding semantics.
 */
export function estimateRepayForTargetHF(
  liquidationPowerUsdWad: bigint,
  currentDebtUsdc: bigint,
  targetHealthFactorWad: bigint
): bigint {
  if (currentDebtUsdc === 0n || targetHealthFactorWad <= WAD) return 0n;
  if (liquidationPowerUsdWad === 0n) return currentDebtUsdc;
  const targetDebtUsdWad = (liquidationPowerUsdWad * WAD) / targetHealthFactorWad;
  const targetDebtUsdc = targetDebtUsdWad / 10n ** 12n; // 18 dec -> 6 dec floor
  if (targetDebtUsdc >= currentDebtUsdc) return 0n;
  return currentDebtUsdc - targetDebtUsdc;
}

/**
 * Deterministic natural-language command planner for the Merged Repay Agent.
 * Reads live onchain positions and produces exact, auditable transaction plans with zero hallucinations.
 */
export function planRepayAgentCommand(params: {
  prompt: string;
  positions: UserPositionSnapshot[];
  walletUsdcBalance: bigint;
  agentAllowance: bigint;
  preferredMarketId?: Hex;
}): AgentPlannedAction {
  const raw = params.prompt.trim();
  const lower = raw.toLowerCase();
  const target = pickTargetMarket(lower, params.positions, params.preferredMarketId);
  const pos = target.position;
  const debt = pos?.debtAssets ?? 0n;
  const hf = pos?.healthFactorWad ?? MAX_UINT256;

  // 1. Disable guard command
  if (
    (lower.includes("disable") || lower.includes("stop") || lower.includes("pause") || lower.includes("turn off")) &&
    (lower.includes("guard") || lower.includes("auto") || lower.includes("policy") || lower.includes("agent"))
  ) {
    return {
      kind: "DISABLE_GUARD",
      marketId: target.marketId,
      marketName: target.marketName,
      summary: `Disable Auto-Repay Guard for ${target.marketName}.`,
      details: [
        "Turns off automatic keeper execution onchain while leaving your existing loan untouched.",
        "You can re-enable protection or execute manual repayments anytime.",
      ],
    };
  }

  // 2. Configure / enable Auto-Repay Guard policy
  if (
    lower.includes("guard") ||
    lower.includes("auto") ||
    lower.includes("protect") ||
    lower.includes("watch") ||
    lower.includes("policy")
  ) {
    const nums = Array.from(lower.matchAll(/(\d+(?:\.\d+)?)/g)).map((m) => Number(m[1]));
    const triggerNum = nums[0] && nums[0] >= 1.05 && nums[0] <= 5 ? nums[0] : 1.4;
    const targetNum =
      nums[1] && nums[1] > triggerNum && nums[1] <= 10
        ? nums[1]
        : Number((triggerNum + 0.6).toFixed(2));
    const repayFull = lower.includes("full") || lower.includes("all");

    const triggerWad = parseWadDecimal(String(triggerNum));
    const targetWad = parseWadDecimal(String(targetNum));

    return {
      kind: "SET_GUARD",
      marketId: target.marketId,
      marketName: target.marketName,
      triggerHealthFactorWad: triggerWad,
      targetHealthFactorWad: targetWad,
      maxRepayPerTx: 5_000_000_000n, // $5,000 cap per auto-repay
      cooldownSeconds: 60n,
      repayFullOnTrigger: repayFull,
      summary: repayFull
        ? `Arm Auto-Repay Guard on ${target.marketName}: repay 100% of debt if Health Factor drops below ${triggerNum.toFixed(2)}.`
        : `Arm Auto-Repay Guard on ${target.marketName}: auto-repay whenever Health Factor <= ${triggerNum.toFixed(2)} to restore HF to ${targetNum.toFixed(2)}.`,
      details: [
        `Max per execution: $5,000.00 USDC · Cooldown: 60s · Non-custodial wallet allowance.`,
        `Current wallet mUSDC: ${formatUsdc(params.walletUsdcBalance)} · Agent allowance: ${formatUsdc(params.agentAllowance)}.`,
      ],
    };
  }

  // 3. Target Health Factor repayment ("bring HF to 2.0", "raise health factor to 2.5")
  const targetHfMatch = lower.match(
    /(?:hf|health(?:\s*factor)?)\s*(?:to|at|up\s*to|=>|->|=)?\s*(\d+(?:\.\d+)?)/i
  );
  if (targetHfMatch && (lower.includes("repay") || lower.includes("bring") || lower.includes("raise") || lower.includes("restore") || lower.includes("boost") || lower.includes("target"))) {
    const desiredNum = Number(targetHfMatch[1]);
    const targetWad = parseWadDecimal(String(desiredNum));

    if (debt === 0n) {
      return {
        kind: "STATUS",
        summary: `No open debt found in ${target.marketName}.`,
        details: ["Your Health Factor is already unlimited (no debt to repay)."],
      };
    }

    if (desiredNum <= 1.05 || (hf !== MAX_UINT256 && targetWad <= hf)) {
      return {
        kind: "STATUS",
        summary: `${target.marketName} is already at HF ${formatHealthFactor(hf)}.`,
        details: [
          `Choose a target Health Factor above ${formatHealthFactor(hf)} (for example, "Restore HF to 2.5").`,
        ],
      };
    }

    const estNeeded = estimateRepayForTargetHF(
      pos?.liquidationPowerUsdWad ?? 0n,
      debt,
      targetWad
    );

    return {
      kind: "REPAY_TARGET_HF",
      marketId: target.marketId,
      marketName: target.marketName,
      targetHealthFactorWad: targetWad,
      estimatedRepayUsdc: estNeeded,
      summary: `Restore ${target.marketName} Health Factor from ${formatHealthFactor(hf)} to ${desiredNum.toFixed(2)}.`,
      details: [
        `Estimated USDC required: ${formatUsdc(estNeeded)} (exact debt calculated onchain at execution).`,
        `Wallet mUSDC: ${formatUsdc(params.walletUsdcBalance)} · Agent allowance: ${formatUsdc(params.agentAllowance)}.`,
      ],
    };
  }

  // 4. Full repayment ("repay all", "clear debt", "pay off", "close loan")
  if (
    (lower.includes("repay") || lower.includes("pay") || lower.includes("clear") || lower.includes("close") || lower.includes("settle")) &&
    (lower.includes("all") || lower.includes("full") || lower.includes("100%") || lower.includes("everything") || lower.includes("max") || lower.includes("clear"))
  ) {
    if (debt === 0n) {
      return {
        kind: "STATUS",
        summary: `You currently have $0.00 debt in ${target.marketName}.`,
        details: ["Nothing to repay right now. Open a position on /app/borrow to test agent repayment."],
      };
    }

    return {
      kind: "REPAY_AMOUNT",
      marketId: target.marketId,
      marketName: target.marketName,
      amountUsdc: debt,
      repayAll: true,
      summary: `Repay 100% of your ${target.marketName} loan (${formatUsdc(debt)} + live accrued interest).`,
      details: [
        "Dust-safe full repayment accrues per-second interest onchain and clears residual debt strictly to $0.00.",
        `Wallet mUSDC: ${formatUsdc(params.walletUsdcBalance)} · Agent allowance: ${formatUsdc(params.agentAllowance)}.`,
      ],
    };
  }

  // 5. Percentage repayment ("repay 50%", "repay half", "repay 25%")
  const pctMatch = lower.match(/(\d+(?:\.\d+)?)\s*%/);
  const isHalf = lower.includes("half");
  if ((pctMatch || isHalf) && (lower.includes("repay") || lower.includes("pay") || lower.includes("reduce") || lower.includes("trim"))) {
    if (debt === 0n) {
      return {
        kind: "STATUS",
        summary: `No open debt in ${target.marketName} to reduce.`,
        details: ["Borrow USDC first or switch markets to test percentage repayments."],
      };
    }
    const pct = isHalf ? 50 : Math.min(100, Math.max(1, Number(pctMatch![1])));
    const repayAll = pct >= 100;
    const amt = repayAll ? debt : (debt * BigInt(Math.round(pct * 100))) / 10_000n;
    const finalAmt = amt > 0n ? amt : 1n;

    return {
      kind: "REPAY_AMOUNT",
      marketId: target.marketId,
      marketName: target.marketName,
      amountUsdc: finalAmt,
      repayAll,
      summary: `Repay ${pct}% of your ${target.marketName} debt (${formatUsdc(finalAmt)}).`,
      details: [
        `Remaining debt after repay: ~${formatUsdc(debt > finalAmt ? debt - finalAmt : 0n)}.`,
        `Wallet mUSDC: ${formatUsdc(params.walletUsdcBalance)} · Agent allowance: ${formatUsdc(params.agentAllowance)}.`,
      ],
    };
  }

  // 6. Explicit dollar / USDC repayment ("repay $500", "repay 250 usdc on nvda")
  const amtMatch = lower.match(/(?:repay|pay|send|clear)\s*\$?\s*(\d[\d,]*(?:\.\d+)?)/);
  if (amtMatch) {
    const cleanNum = Number(amtMatch[1]!.replace(/,/g, ""));
    if (debt === 0n) {
      return {
        kind: "STATUS",
        summary: `No active debt found in ${target.marketName}.`,
        details: ["Your debt is already $0.00 in this market."],
      };
    }
    const desiredUsdc = BigInt(Math.round(cleanNum * 1e6));
    const capped = desiredUsdc >= debt ? debt : desiredUsdc;
    const repayAll = desiredUsdc >= debt;

    return {
      kind: "REPAY_AMOUNT",
      marketId: target.marketId,
      marketName: target.marketName,
      amountUsdc: capped,
      repayAll,
      summary: repayAll
        ? `Repay full remaining debt in ${target.marketName} (${formatUsdc(debt)}).`
        : `Repay ${formatUsdc(capped)} in ${target.marketName}.`,
      details: [
        `Current debt: ${formatUsdc(debt)} -> Projected debt: ${formatUsdc(debt > capped ? debt - capped : 0n)}.`,
        `Wallet mUSDC: ${formatUsdc(params.walletUsdcBalance)} · Agent allowance: ${formatUsdc(params.agentAllowance)}.`,
      ],
    };
  }

  // 7. Default: Live Health & Loan Summary across all active positions
  const activeWithDebt = params.positions.filter((p) => p.debtAssets > 0n);
  if (activeWithDebt.length === 0) {
    return {
      kind: "STATUS",
      summary: "All positions are currently debt-free across Merged.",
      details: [
        `Wallet mUSDC ready for Auto-Repay Guard: ${formatUsdc(params.walletUsdcBalance)}.`,
        'Try: "Guard AAPL below 1.4 targeting 2.0" to pre-arm 24/7 protection before borrowing.',
      ],
    };
  }

  const lines = activeWithDebt.map((p) => {
    const m = BASE_SEPOLIA_MARKETS.find((x) => x.id === p.marketId);
    const riskNote =
      p.healthFactorWad <= (13n * WAD) / 10n
        ? "Caution: consider repaying or arming Auto-Guard"
        : "Healthy";
    return `${m?.name ?? p.marketType}: Debt ${formatUsdc(p.debtAssets)} · HF ${formatHealthFactor(p.healthFactorWad)} (${riskNote})`;
  });

  return {
    kind: "STATUS",
    summary: `Monitoring ${activeWithDebt.length} active loan${activeWithDebt.length > 1 ? "s" : ""} on Base Sepolia.`,
    details: [
      ...lines,
      'Try: "Repay 50%", "Restore HF to 2.2", "Repay all", or "Guard below 1.4 target 2.0".',
    ],
  };
}
