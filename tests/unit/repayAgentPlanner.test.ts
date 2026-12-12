import { describe, expect, it } from "vitest";
import { BASE_SEPOLIA_MARKETS } from "../../src/config/markets";
import {
  estimateRepayForTargetHF,
  planRepayAgentCommand,
} from "../../src/lib/agent/repayAgentPlanner";
import { WAD } from "../../src/lib/risk/riskEngine";
import type { UserPositionSnapshot } from "../../src/types/protocol";

const AAPL_MARKET = BASE_SEPOLIA_MARKETS[0]!;

function mockPosition(debtUsdc: bigint, liqPowerUsd: bigint): UserPositionSnapshot {
  const debtUsdWad = debtUsdc * 10n ** 12n;
  return {
    marketId: AAPL_MARKET.id,
    marketType: "ISOLATED",
    user: "0x0000000000000000000000000000000000000001",
    holdings: [],
    collateralValueUsdWad: (liqPowerUsd * 100n) / 70n,
    borrowPowerUsdWad: (liqPowerUsd * 55n) / 70n,
    liquidationPowerUsdWad: liqPowerUsd,
    scaledDebt: debtUsdc,
    debtAssets: debtUsdc,
    debtValueUsdWad: debtUsdWad,
    healthFactorWad: debtUsdWad > 0n ? (liqPowerUsd * WAD) / debtUsdWad : 2n ** 256n - 1n,
    currentLtvBps: 4000,
    maxBorrowAssets: 2_000_000_000n,
    oracleValid: true,
  };
}

describe("Merged Repay Agent Command Planner", () => {
  it("computes exact USDC needed to restore Health Factor", () => {
    // $14,000 liq power, $8,000 debt (HF 1.75) -> target 2.50 needs $5,600 debt => repay $2,400
    const needed = estimateRepayForTargetHF(14_000n * WAD, 8_000_000_000n, (25n * WAD) / 10n);
    expect(needed).toBe(2_400_000_000n);
  });

  it("plans dollar, percentage, target HF, full repay, and auto-guard commands deterministically", () => {
    const pos = [mockPosition(8_000_000_000n, 14_000n * WAD)];

    const pAmt = planRepayAgentCommand({
      prompt: "Repay $500 on AAPL",
      positions: pos,
      walletUsdcBalance: 10_000_000_000n,
      agentAllowance: 10_000_000_000n,
    });
    expect(pAmt.kind).toBe("REPAY_AMOUNT");
    if (pAmt.kind === "REPAY_AMOUNT") {
      expect(pAmt.amountUsdc).toBe(500_000_000n);
      expect(pAmt.repayAll).toBe(false);
    }

    const pPct = planRepayAgentCommand({
      prompt: "Repay 50% of my debt",
      positions: pos,
      walletUsdcBalance: 10_000_000_000n,
      agentAllowance: 10_000_000_000n,
    });
    expect(pPct.kind).toBe("REPAY_AMOUNT");
    if (pPct.kind === "REPAY_AMOUNT") {
      expect(pPct.amountUsdc).toBe(4_000_000_000n);
    }

    const pHf = planRepayAgentCommand({
      prompt: "Bring HF to 2.5",
      positions: pos,
      walletUsdcBalance: 10_000_000_000n,
      agentAllowance: 10_000_000_000n,
    });
    expect(pHf.kind).toBe("REPAY_TARGET_HF");
    if (pHf.kind === "REPAY_TARGET_HF") {
      expect(pHf.estimatedRepayUsdc).toBe(2_400_000_000n);
    }

    const pGuard = planRepayAgentCommand({
      prompt: "Guard AAPL below 1.35 targeting 2.0",
      positions: pos,
      walletUsdcBalance: 10_000_000_000n,
      agentAllowance: 10_000_000_000n,
    });
    expect(pGuard.kind).toBe("SET_GUARD");
    if (pGuard.kind === "SET_GUARD") {
      expect(pGuard.triggerHealthFactorWad).toBe(1_350_000_000_000_000_000n);
      expect(pGuard.targetHealthFactorWad).toBe(2_000_000_000_000_000_000n);
    }
  });
});
