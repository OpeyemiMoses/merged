import { describe, expect, it } from "vitest";
import type { Address } from "viem";
import { createBaseSepoliaPublicClient } from "@/config/chains";
import { BASE_SEPOLIA_CONFIG } from "@/config/contracts";
import { MARKET_IDS } from "@/config/markets";
import { readB20TokenSnapshot } from "@/lib/b20/b20Adapter";
import { verifyAllowlistedAssets, verifyCandidateAsset } from "@/lib/b20/stockDiscovery";
import {
  readAllMarketSnapshots,
  readProtocolTransparencySnapshot,
  readSupplierPosition,
  readUserPosition,
} from "@/lib/contracts/protocolReader";
import { fetchProtocolActivity } from "@/lib/indexer/marketIndexer";
import { previewPositionRisk } from "@/lib/risk/riskEngine";

const DEPLOYER_TEST_WALLET: Address = "0x787cFA306959Dbf8e3ED507DbB444e50d6e276Fa";

describe("Live Base Sepolia Integration — SDK against deployed contracts", () => {
  const client = createBaseSepoliaPublicClient();

  it("verifies all allowlisted B20 test assets onchain and rejects counterfeit same-symbol tokens", async () => {
    const reports = await verifyAllowlistedAssets(client);
    expect(reports.length).toBe(6);

    for (const report of reports) {
      expect(report.checks.chainMatches).toBe(true);
      expect(report.checks.inProtocolAllowlist).toBe(true);
      expect(report.checks.contractDeployed).toBe(true);
      expect(report.checks.b20InterfaceVerified).toBe(true);
      expect(report.checks.onchainRegistryAllowlisted).toBe(true);
      expect(report.checks.manualAdminEnabled).toBe(true);
      expect(report.isTestAsset).toBe(true);
      expect(report.disclaimer).toContain("not a real stock");
    }

    // Counterfeit token claiming ticker "mAAPL" at another address must be rejected
    const fakeReport = await verifyCandidateAsset(client, {
      chainId: 84532,
      tokenAddress: "0x000000000000000000000000000000000000dEaD",
      symbol: "mAAPL",
      source: "BASE_TOKENIZED_STOCKS_API",
    });
    expect(fakeReport.accepted).toBe(false);
    expect(fakeReport.checks.inProtocolAllowlist).toBe(false);
    expect(fakeReport.rejectionReasons.length).toBeGreaterThan(0);
  });

  it("reads live B20 snapshots, market snapshots, supplier positions, and protocol transparency", async () => {
    const b20Aapl = await readB20TokenSnapshot(client, BASE_SEPOLIA_CONFIG.mockMarkets.mAAPL);
    expect(b20Aapl.symbol).toBe("mAAPL");
    expect(b20Aapl.isB20Compliant).toBe(true);
    expect(b20Aapl.isTestAsset).toBe(true);
    expect(b20Aapl.multiplierWad).toBe(10n ** 18n);

    const markets = await readAllMarketSnapshots(client);
    expect(markets.length).toBe(7);

    const aaplMarket = markets.find((m) => m.descriptor.id === MARKET_IDS.ISOLATED_AAPL)!;
    const nvdaMarket = markets.find((m) => m.descriptor.id === MARKET_IDS.ISOLATED_NVDA)!;
    const msftMarket = markets.find((m) => m.descriptor.id === MARKET_IDS.ISOLATED_MSFT)!;
    const amznMarket = markets.find((m) => m.descriptor.id === MARKET_IDS.ISOLATED_AMZN)!;
    const tslaMarket = markets.find((m) => m.descriptor.id === MARKET_IDS.ISOLATED_TSLA)!;
    const googlMarket = markets.find((m) => m.descriptor.id === MARKET_IDS.ISOLATED_GOOGL)!;
    const portMarket = markets.find((m) => m.descriptor.id === MARKET_IDS.PORTFOLIO_B20)!;

    expect(aaplMarket.active).toBe(true);
    expect(aaplMarket.availableLiquidity).toBeGreaterThanOrEqual(25_000_000_000n);
    expect(nvdaMarket.availableLiquidity).toBeGreaterThanOrEqual(25_000_000_000n);
    expect(msftMarket.active).toBe(true);
    expect(msftMarket.availableLiquidity).toBeGreaterThanOrEqual(25_000_000_000n);
    expect(amznMarket.active).toBe(true);
    expect(amznMarket.availableLiquidity).toBeGreaterThanOrEqual(25_000_000_000n);
    expect(tslaMarket.active).toBe(true);
    expect(tslaMarket.availableLiquidity).toBeGreaterThanOrEqual(25_000_000_000n);
    expect(googlMarket.active).toBe(true);
    expect(googlMarket.availableLiquidity).toBeGreaterThanOrEqual(25_000_000_000n);
    expect(portMarket.availableLiquidity).toBeGreaterThanOrEqual(50_000_000_000n);

    const supplierPos = await readSupplierPosition(client, MARKET_IDS.PORTFOLIO_B20, DEPLOYER_TEST_WALLET);
    expect(supplierPos.shareBalance).toBeGreaterThan(0n);
    expect(supplierPos.underlyingClaimAssets).toBeGreaterThanOrEqual(50_000_000_000n);
    expect(supplierPos.liquidityConstrained).toBe(false);

    const transparency = await readProtocolTransparencySnapshot(client);
    expect(transparency.chainId).toBe(84532);
    expect(transparency.posture).toBe("testnet-prototype-unaudited");
    expect(transparency.timelockDelay).toBe(86_400n);
  });

  it("matches TypeScript riskEngine preview to live onchain PositionManager.getPositionSummary()", async () => {
    const [markets, onchainPos] = await Promise.all([
      readAllMarketSnapshots(client),
      readUserPosition(client, MARKET_IDS.PORTFOLIO_B20, DEPLOYER_TEST_WALLET),
    ]);

    const portMarket = markets.find((m) => m.descriptor.id === MARKET_IDS.PORTFOLIO_B20)!;
    expect(onchainPos.holdings.length).toBe(6);

    // Mirror onchain holdings into pure TypeScript riskEngine
    const preview = previewPositionRisk({
      marketType: "PORTFOLIO",
      holdings: onchainPos.holdings.map((h) => {
        const oracle = portMarket.oracles[h.tokenAddress]!;
        return {
          tokenAddress: h.tokenAddress,
          rawAmount: h.rawAmount,
          tokenDecimals: 18,
          price: oracle.price,
          priceDecimals: oracle.decimals,
          oracleValid: oracle.valid,
          assetPaused: false,
          isB20: true,
          priceIncludesMultiplier: oracle.priceIncludesMultiplier,
          multiplierWad: h.multiplierWad,
          collateralFactorBps: h.collateralFactorBps,
          liquidationThresholdBps: h.liquidationThresholdBps,
          concentrationCapBps: h.concentrationCapBps,
          volatilityHaircutBps: 0,
        };
      }),
      debtAssets: onchainPos.debtAssets,
      availablePoolLiquidity: portMarket.availableLiquidity,
      borrowCap: portMarket.borrowCap,
      totalPoolBorrows: portMarket.totalBorrows,
      borrowPaused: portMarket.borrowPaused,
    });

    // Exact wei-for-wei parity between TypeScript preview and live Base Sepolia Solidity contract!
    expect(preview.collateralValueUsdWad).toBe(onchainPos.collateralValueUsdWad);
    expect(preview.borrowPowerUsdWad).toBe(onchainPos.borrowPowerUsdWad);
    expect(preview.liquidationPowerUsdWad).toBe(onchainPos.liquidationPowerUsdWad);
    expect(preview.maxBorrowAssets).toBe(onchainPos.maxBorrowAssets);
    expect(preview.healthFactorWad).toBe(onchainPos.healthFactorWad);
  });

  it("indexes real confirmed Base Sepolia protocol events with BaseScan links", async () => {
    const events = await fetchProtocolActivity(client, {
      user: DEPLOYER_TEST_WALLET,
    });

    expect(events.length).toBeGreaterThan(0);
    const types = new Set(events.map((e) => e.type));
    expect(types.has("SUPPLY")).toBe(true);
    expect(types.has("COLLATERAL_DEPOSITED")).toBe(true);
    expect(types.has("BORROW")).toBe(true);
    expect(types.has("REPAY")).toBe(true);
    expect(events[0]!.explorerUrl).toMatch(/^https:\/\/sepolia\.basescan\.org\/tx\/0x/);
  });
});
