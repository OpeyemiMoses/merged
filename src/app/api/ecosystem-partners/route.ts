import { NextResponse } from "next/server";
import { createPublicClient, http, parseAbi, type Address } from "viem";
import { base } from "viem/chains";
import { runLivePriceRelay, type LivePriceSyncReport } from "@/lib/oracle/livePriceRelay";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const BASE_USDC: Address = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";

const CHAINLINK_ABI = parseAbi([
  "function latestRoundData() view returns (uint80 roundId, int256 answer, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound)",
]);

interface BaseMainnetB20CatalogItem {
  symbol: string;
  name: string;
  tokenAddress: Address;
  navFeedAddress: Address;
}

const BASE_MAINNET_B20_NAV_FEEDS: readonly BaseMainnetB20CatalogItem[] = [
  {
    symbol: "GOOGLc",
    name: "Alphabet Inc.",
    tokenAddress: "0xb2000000000000000000002D0BA3164cc74f58B7",
    navFeedAddress: "0x5bF49E0ffA937CE2FfF033c739aD7C634c4D34F2",
  },
  {
    symbol: "TSLAc",
    name: "Tesla Inc.",
    tokenAddress: "0xb2000000000000000000001e800a7f5189430cD0",
    navFeedAddress: "0xFaf869185383a24F8cb00e27BdA6b63B9905DCb4",
  },
  {
    symbol: "MSTRc",
    name: "Strategy Inc.",
    tokenAddress: "0xb2000000000000000000001483044398E6C32864",
    navFeedAddress: "0xB3cE282CD188b35DA0E38D8Bc7d58e33173D202a",
  },
  {
    symbol: "CRCLc",
    name: "Circle Internet Group",
    tokenAddress: "0xb20000000000000000000021cE733489578193A4",
    navFeedAddress: "0x0231cF2635D1E17bB5c2462cc7504Ba1fBd61f33",
  },
  {
    symbol: "ANTc",
    name: "Anthropic, PBC",
    tokenAddress: "0xb2000000000000000000001a49A640E3972c3743",
    navFeedAddress: "0xeEDc7412E991a3F2BD693eb2aC7fB0F27d4660dA",
  },
  {
    symbol: "INTCc",
    name: "Intel Corporation",
    tokenAddress: "0xb20000000000000000000024604495E456A5a66c",
    navFeedAddress: "0xAB657C39bac0D5886250D70849e2E3E008F2EECB",
  },
];

export interface ChainlinkNavEntry {
  symbol: string;
  name: string;
  feedAddress: Address;
  priceUsd: number | null;
  updatedAt: string | null;
  explorerUrl: string;
}

export interface AerodromePoolEntry {
  pair: string;
  dex: string;
  tokenSymbol: string;
  tokenAddress: string;
  priceUsd: number;
  liquidityUsd: number;
  volume24hUsd: number;
  swapUrl: string;
  analyticsUrl: string;
}

export interface MorphoMarketEntry {
  marketId: string;
  pair: string;
  category: "B20_STOCK" | "BASE_BENCHMARK";
  collateralSymbol: string;
  loanSymbol: string;
  lltvPct: number;
  borrowApyPct: number;
  supplyApyPct: number;
  supplyAssetsUsd: number;
  utilizationPct: number;
  appUrl: string;
}

export interface EcosystemPartnersPayload {
  fetchedAt: string;
  priceRelay: LivePriceSyncReport | null;
  chainlinkNavFeeds: ChainlinkNavEntry[];
  aerodromePools: AerodromePoolEntry[];
  morphoMarkets: MorphoMarketEntry[];
}

async function fetchChainlinkNavFeeds(): Promise<ChainlinkNavEntry[]> {
  const rpc = process.env.BASE_MAINNET_RPC_URL || "https://base-rpc.publicnode.com";
  const client = createPublicClient({
    chain: base,
    transport: http(rpc, { retryCount: 2, timeout: 10_000 }),
  });

  return Promise.all(
    BASE_MAINNET_B20_NAV_FEEDS.map(async (item) => {
      try {
        const [, answer, , updatedAt] = await client.readContract({
          address: item.navFeedAddress,
          abi: CHAINLINK_ABI,
          functionName: "latestRoundData",
        });
        return {
          symbol: item.symbol,
          name: item.name,
          feedAddress: item.navFeedAddress,
          priceUsd: answer > 0n ? Number(answer) / 1e8 : null,
          updatedAt: updatedAt > 0n ? new Date(Number(updatedAt) * 1000).toISOString() : null,
          explorerUrl: `https://basescan.org/address/${item.navFeedAddress}`,
        };
      } catch {
        return {
          symbol: item.symbol,
          name: item.name,
          feedAddress: item.navFeedAddress,
          priceUsd: null,
          updatedAt: null,
          explorerUrl: `https://basescan.org/address/${item.navFeedAddress}`,
        };
      }
    })
  );
}

async function fetchAerodromeB20Pools(): Promise<AerodromePoolEntry[]> {
  try {
    // Query live Base Mainnet B20 token pairs on DexScreener (filtering for Aerodrome pools)
    const tokenAddresses = [
      "0xb2000000000000000000002D0BA3164cc74f58B7", // GOOGLc
      "0xb2000000000000000000001e800a7f5189430cD0", // TSLAc
    ];
    // Also search DexScreener for MSTRc & CRCLc on Base
    const [byAddrRes, mstrRes] = await Promise.all([
      fetch(`https://api.dexscreener.com/latest/dex/tokens/${tokenAddresses.join(",")}`, {
        signal: AbortSignal.timeout(8_000),
        cache: "no-store",
      }),
      fetch("https://api.dexscreener.com/latest/dex/search?q=MSTRc%20USDC", {
        signal: AbortSignal.timeout(8_000),
        cache: "no-store",
      }),
    ]);

    type RawPair = {
      chainId?: string;
      dexId?: string;
      url?: string;
      priceUsd?: string;
      baseToken?: { symbol?: string; address?: string };
      quoteToken?: { symbol?: string; address?: string };
      liquidity?: { usd?: number };
      volume?: { h24?: number };
    };

    const pairs: RawPair[] = [];
    if (byAddrRes.ok) {
      const j = (await byAddrRes.json()) as { pairs?: RawPair[] };
      if (Array.isArray(j.pairs)) pairs.push(...j.pairs);
    }
    if (mstrRes.ok) {
      const j = (await mstrRes.json()) as { pairs?: RawPair[] };
      if (Array.isArray(j.pairs)) pairs.push(...j.pairs);
    }

    const seen = new Set<string>();
    const aeroPairs = pairs
      .filter((p) => {
        if (p.chainId !== "base") return false;
        const dex = (p.dexId || "").toLowerCase();
        if (!dex.includes("aero")) return false;
        const liq = p.liquidity?.usd ?? 0;
        return liq >= 5_000 && Boolean(p.baseToken?.symbol && p.baseToken?.address);
      })
      .sort((a, b) => (b.liquidity?.usd ?? 0) - (a.liquidity?.usd ?? 0))
      .filter((p) => {
        const key = `${p.baseToken?.symbol}/${p.quoteToken?.symbol}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .slice(0, 6);

    return aeroPairs.map((p) => {
      const tokenAddr = p.baseToken!.address!;
      const tokenSym = p.baseToken!.symbol!;
      const quoteSym = p.quoteToken?.symbol ?? "USDC";
      return {
        pair: `${tokenSym}/${quoteSym}`,
        dex: "Aerodrome",
        tokenSymbol: tokenSym,
        tokenAddress: tokenAddr,
        priceUsd: Number(p.priceUsd || 0),
        liquidityUsd: p.liquidity?.usd ?? 0,
        volume24hUsd: p.volume?.h24 ?? 0,
        swapUrl: `https://aerodrome.finance/swap?from=${BASE_USDC}&to=${tokenAddr}`,
        analyticsUrl: p.url || `https://aerodrome.finance/swap?from=${BASE_USDC}&to=${tokenAddr}`,
      };
    });
  } catch {
    return [];
  }
}

async function fetchMorphoBaseMarkets(): Promise<MorphoMarketEntry[]> {
  try {
    const res = await fetch("https://blue-api.morpho.org/graphql", {
      method: "POST",
      headers: { "content-type": "application/json" },
      signal: AbortSignal.timeout(8_000),
      cache: "no-store",
      body: JSON.stringify({
        query: `{
          googl: markets(first: 3, where: { chainId_in: [8453], search: "GOOGLc" }, orderBy: SupplyAssetsUsd, orderDirection: Desc) {
            items {
              marketId
              lltv
              collateralAsset { symbol }
              loanAsset { symbol }
              state { borrowApy supplyApy supplyAssetsUsd utilization }
            }
          }
          tsla: markets(first: 2, where: { chainId_in: [8453], search: "TSLAc" }, orderBy: SupplyAssetsUsd, orderDirection: Desc) {
            items {
              marketId
              lltv
              collateralAsset { symbol }
              loanAsset { symbol }
              state { borrowApy supplyApy supplyAssetsUsd utilization }
            }
          }
          benchmarks: markets(first: 4, where: { chainId_in: [8453], listed: true }, orderBy: SupplyAssetsUsd, orderDirection: Desc) {
            items {
              marketId
              lltv
              collateralAsset { symbol }
              loanAsset { symbol }
              state { borrowApy supplyApy supplyAssetsUsd utilization }
            }
          }
        }`,
      }),
    });

    if (!res.ok) return [];
    type RawMorphoMarket = {
      marketId: string;
      lltv: string;
      collateralAsset?: { symbol?: string };
      loanAsset?: { symbol?: string };
      state?: {
        borrowApy?: number;
        supplyApy?: number;
        supplyAssetsUsd?: number;
        utilization?: number;
      };
    };

    const json = (await res.json()) as {
      data?: {
        googl?: { items?: RawMorphoMarket[] };
        tsla?: { items?: RawMorphoMarket[] };
        benchmarks?: { items?: RawMorphoMarket[] };
      };
    };

    const toEntry = (m: RawMorphoMarket, category: MorphoMarketEntry["category"]): MorphoMarketEntry => {
      const col = m.collateralAsset?.symbol ?? "Collateral";
      const loan = m.loanAsset?.symbol ?? "USDC";
      return {
        marketId: m.marketId,
        pair: `${col} / ${loan}`,
        category,
        collateralSymbol: col,
        loanSymbol: loan,
        lltvPct: Number(m.lltv || 0) / 1e16,
        borrowApyPct: (m.state?.borrowApy ?? 0) * 100,
        supplyApyPct: (m.state?.supplyApy ?? 0) * 100,
        supplyAssetsUsd: m.state?.supplyAssetsUsd ?? 0,
        utilizationPct: (m.state?.utilization ?? 0) * 100,
        appUrl: `https://app.morpho.org/base/market/${m.marketId}`,
      };
    };

    const b20Items = [
      ...(json.data?.googl?.items ?? []),
      ...(json.data?.tsla?.items ?? []),
    ]
      .filter((m) => m.loanAsset?.symbol === "USDC" && (m.collateralAsset?.symbol?.endsWith("c") ?? false))
      .slice(0, 3)
      .map((m) => toEntry(m, "B20_STOCK"));

    const benchmarkItems = (json.data?.benchmarks?.items ?? [])
      .filter((m) => m.loanAsset?.symbol === "USDC")
      .slice(0, 3)
      .map((m) => toEntry(m, "BASE_BENCHMARK"));

    const seen = new Set<string>();
    return [...b20Items, ...benchmarkItems].filter((item) => {
      if (seen.has(item.marketId)) return false;
      seen.add(item.marketId);
      return true;
    });
  } catch {
    return [];
  }
}

let cached: { at: number; payload: EcosystemPartnersPayload } | null = null;
const CACHE_TTL_MS = 45_000;

export async function GET() {
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) {
    return NextResponse.json(cached.payload, { status: 200 });
  }

  const [relayRes, chainlinkRes, aeroRes, morphoRes] = await Promise.allSettled([
    runLivePriceRelay({ syncOnchain: false }),
    fetchChainlinkNavFeeds(),
    fetchAerodromeB20Pools(),
    fetchMorphoBaseMarkets(),
  ]);

  const payload: EcosystemPartnersPayload = {
    fetchedAt: new Date().toISOString(),
    priceRelay: relayRes.status === "fulfilled" ? relayRes.value : null,
    chainlinkNavFeeds: chainlinkRes.status === "fulfilled" ? chainlinkRes.value : [],
    aerodromePools: aeroRes.status === "fulfilled" ? aeroRes.value : [],
    morphoMarkets: morphoRes.status === "fulfilled" ? morphoRes.value : [],
  };

  cached = { at: Date.now(), payload };
  return NextResponse.json(payload, { status: 200 });
}
