import { describe, expect, it } from "vitest";
import { getAllowlistedAssetByAddress, isAllowlistedAddress } from "@/config/assets";
import { assertSupportedTestnetChain, BASE_MAINNET_CHAIN_ID, BASE_SEPOLIA_CHAIN_ID } from "@/config/chains";
import { BASE_SEPOLIA_CONFIG } from "@/config/contracts";
import { MARKET_IDS } from "@/config/markets";
import { buildBorrowTx, buildDepositCollateralTx } from "@/lib/contracts/transactionService";
import { classifyOracleStatus } from "@/lib/oracle/oracleService";

describe("Strict allowlist, safety boundaries & oracle classification", () => {
  it("blocks Base Mainnet (8453) strictly at the SDK layer", () => {
    expect(() => assertSupportedTestnetChain(BASE_SEPOLIA_CHAIN_ID)).not.toThrow();
    expect(() => assertSupportedTestnetChain(BASE_MAINNET_CHAIN_ID)).toThrow(/SAFETY BLOCK/);
    expect(() =>
      buildBorrowTx({
        chainId: BASE_MAINNET_CHAIN_ID,
        marketId: MARKET_IDS.ISOLATED_AAPL,
        assets: 100_000_000n,
      })
    ).toThrow(/SAFETY BLOCK/);
  });

  it("identifies collateral strictly by verified contract address and rejects fake addresses", () => {
    const validAapl = BASE_SEPOLIA_CONFIG.mockMarkets.mAAPL;
    const counterfeitAapl = "0x000000000000000000000000000000000000dEaD" as const;

    const record = getAllowlistedAssetByAddress(validAapl);
    expect(record).toBeDefined();
    expect(record?.isTestAsset).toBe(true);
    expect(record?.disclaimer).toContain("not a real stock");

    expect(isAllowlistedAddress(validAapl)).toBe(true);
    expect(isAllowlistedAddress(counterfeitAapl)).toBe(false);

    expect(() =>
      buildDepositCollateralTx({
        marketId: MARKET_IDS.ISOLATED_AAPL,
        tokenAddress: counterfeitAapl,
        rawAmount: 10n ** 18n,
      })
    ).toThrow(/non-allowlisted/i);
  });

  it("classifies all oracle fail-safe states accurately", () => {
    const base = {
      configured: true,
      oraclePaused: false,
      corporateActionHalted: false,
      sequencerUp: true,
      price: 200n * 10n ** 8n,
      updatedAt: 1_000_000n,
      nowSeconds: 1_000_100n,
      maxAgeSeconds: 3600n,
      validOnchain: true,
    };

    expect(classifyOracleStatus(base)).toBe("HEALTHY");
    expect(classifyOracleStatus({ ...base, configured: false })).toBe("UNCONFIGURED");
    expect(classifyOracleStatus({ ...base, corporateActionHalted: true })).toBe("CORPORATE_ACTION_HALTED");
    expect(classifyOracleStatus({ ...base, oraclePaused: true })).toBe("PAUSED");
    expect(classifyOracleStatus({ ...base, sequencerUp: false })).toBe("SEQUENCER_DOWN");
    expect(classifyOracleStatus({ ...base, price: 0n })).toBe("INVALID_PRICE");
    expect(classifyOracleStatus({ ...base, nowSeconds: 1_005_000n })).toBe("STALE");
  });
});
