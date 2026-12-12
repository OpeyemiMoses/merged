import {
  createPublicClient,
  createWalletClient,
  encodeFunctionData,
  http,
  parseAbi,
  type Address,
  type Hex,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { base } from "viem/chains";
import {
  BASE_SEPOLIA_CHAIN_ID,
  createBaseSepoliaPublicClient,
  DEFAULT_BASE_SEPOLIA_RPC_URL,
  getTxExplorerUrl,
  SUPPORTED_CHAIN,
} from "@/config/chains";
import { BASE_SEPOLIA_CONFIG } from "@/config/contracts";
import { appendBuilderCodeSuffix } from "@/lib/contracts/builderCode";

const AGGREGATOR_V3_ABI = parseAbi([
  "function latestRoundData() view returns (uint80 roundId, int256 answer, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound)",
  "function updateAnswer(int256 newAnswer) external",
]);

export interface RelayFeedSpec {
  symbol: "mAAPL" | "mNVDA" | "mMSFT" | "mAMZN" | "mTSLA" | "mGOOGL";
  equityTicker: string;
  sepoliaFeedAddress: Address;
  baseMainnetChainlinkFeed?: Address;
  baseMainnetB20Symbol?: string;
}

export const LIVE_PRICE_RELAY_FEEDS: readonly RelayFeedSpec[] = [
  {
    symbol: "mAAPL",
    equityTicker: "AAPL",
    sepoliaFeedAddress: BASE_SEPOLIA_CONFIG.mockMarkets.aaplFeed,
  },
  {
    symbol: "mNVDA",
    equityTicker: "NVDA",
    sepoliaFeedAddress: BASE_SEPOLIA_CONFIG.mockMarkets.nvdaFeed,
  },
  {
    symbol: "mMSFT",
    equityTicker: "MSFT",
    sepoliaFeedAddress: BASE_SEPOLIA_CONFIG.mockMarkets.msftFeed,
  },
  {
    symbol: "mAMZN",
    equityTicker: "AMZN",
    sepoliaFeedAddress: BASE_SEPOLIA_CONFIG.mockMarkets.amznFeed,
  },
  {
    symbol: "mTSLA",
    equityTicker: "TSLA",
    sepoliaFeedAddress: BASE_SEPOLIA_CONFIG.mockMarkets.tslaFeed,
    baseMainnetChainlinkFeed: "0xFaf869185383a24F8cb00e27BdA6b63B9905DCb4",
    baseMainnetB20Symbol: "TSLAc",
  },
  {
    symbol: "mGOOGL",
    equityTicker: "GOOGL",
    sepoliaFeedAddress: BASE_SEPOLIA_CONFIG.mockMarkets.googlFeed,
    baseMainnetChainlinkFeed: "0x5bF49E0ffA937CE2FfF033c739aD7C634c4D34F2",
    baseMainnetB20Symbol: "GOOGLc",
  },
];

export interface LiveRelayFeedResult {
  symbol: string;
  equityTicker: string;
  sepoliaFeedAddress: Address;
  baseMainnetChainlinkFeed: Address | null;
  source: "CHAINLINK_BASE_MAINNET_NAV" | "LIVE_EQUITY_MARKET" | "UNAVAILABLE";
  sourceLabel: string;
  livePriceUsd: number | null;
  onchainPriceUsd: number;
  onchainUpdatedAt: string;
  deltaPct: number | null;
  synced: boolean;
  txHash?: Hex;
  explorerUrl?: string;
  note?: string;
}

export interface LivePriceSyncReport {
  checkedAt: string;
  relaySignerConfigured: boolean;
  updatedCount: number;
  feeds: LiveRelayFeedResult[];
}

function createBaseMainnetPublicClient() {
  const rpc = process.env.BASE_MAINNET_RPC_URL || "https://base-rpc.publicnode.com";
  return createPublicClient({
    chain: base,
    transport: http(rpc, { retryCount: 2, timeout: 10_000 }),
  });
}

async function fetchYahooEquityPrice8(ticker: string): Promise<bigint | null> {
  try {
    const res = await fetch(
      `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(ticker)}?interval=1d&range=1d`,
      {
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; MergedProtocol/1.0)",
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(8_000),
        cache: "no-store",
      }
    );
    if (!res.ok) return null;
    const json = (await res.json()) as {
      chart?: { result?: Array<{ meta?: { regularMarketPrice?: number; chartPreviousClose?: number } }> };
    };
    const meta = json.chart?.result?.[0]?.meta;
    const px = meta?.regularMarketPrice ?? meta?.chartPreviousClose;
    if (typeof px !== "number" || !Number.isFinite(px) || px <= 0) return null;
    return BigInt(Math.round(px * 1e8));
  } catch {
    return null;
  }
}

async function fetchChainlinkBaseMainnetPrice8(
  mainnetClient: ReturnType<typeof createBaseMainnetPublicClient>,
  feedAddress: Address
): Promise<bigint | null> {
  try {
    const [, answer] = await mainnetClient.readContract({
      address: feedAddress,
      abi: AGGREGATOR_V3_ABI,
      functionName: "latestRoundData",
    });
    if (answer <= 0n) return null;
    return answer;
  } catch {
    return null;
  }
}

function normalizePrivateKey(raw?: string): Hex | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const prefixed = trimmed.startsWith("0x") ? trimmed : `0x${trimmed}`;
  if (!/^0x[0-9a-fA-F]{64}$/.test(prefixed)) return null;
  return prefixed as Hex;
}

/**
 * Reads live stock prices (Chainlink Base Mainnet B20 NAV feeds + live equity market quotes)
 * and optionally relays updates onchain to Base Sepolia MockV3Aggregator feeds.
 */
export async function runLivePriceRelay(options?: {
  syncOnchain?: boolean;
  force?: boolean;
  minDeltaBps?: number;
}): Promise<LivePriceSyncReport> {
  const syncOnchain = options?.syncOnchain ?? false;
  const force = options?.force ?? false;
  const minDeltaBps = options?.minDeltaBps ?? 15; // 0.15% threshold

  const sepoliaClient = createBaseSepoliaPublicClient();
  const mainnetClient = createBaseMainnetPublicClient();

  const rawKey = process.env.AGENT_KEEPER_PRIVATE_KEY || process.env.DEPLOYER_PRIVATE_KEY;
  const key = normalizePrivateKey(rawKey);
  const account = key ? privateKeyToAccount(key) : null;

  const rpcUrl = process.env.NEXT_PUBLIC_BASE_SEPOLIA_RPC_URL || DEFAULT_BASE_SEPOLIA_RPC_URL;
  const walletClient = account
    ? createWalletClient({
        account,
        chain: SUPPORTED_CHAIN,
        transport: http(rpcUrl, { retryCount: 2, timeout: 15_000 }),
      })
    : null;

  // Fetch onchain Base Sepolia prices + real-world prices in parallel
  const entries = await Promise.all(
    LIVE_PRICE_RELAY_FEEDS.map(async (spec) => {
      const [sepoliaRound, chainlinkPx, yahooPx] = await Promise.all([
        sepoliaClient.readContract({
          address: spec.sepoliaFeedAddress,
          abi: AGGREGATOR_V3_ABI,
          functionName: "latestRoundData",
        }),
        spec.baseMainnetChainlinkFeed
          ? fetchChainlinkBaseMainnetPrice8(mainnetClient, spec.baseMainnetChainlinkFeed)
          : Promise.resolve(null),
        fetchYahooEquityPrice8(spec.equityTicker),
      ]);

      const onchainAnswer = sepoliaRound[1];
      const onchainUpdatedAtSec = Number(sepoliaRound[3]);
      const onchainPriceUsd = Number(onchainAnswer) / 1e8;

      let liveAnswer: bigint | null = null;
      let source: LiveRelayFeedResult["source"] = "UNAVAILABLE";
      let sourceLabel = "Unavailable";

      if (chainlinkPx && chainlinkPx > 0n) {
        liveAnswer = chainlinkPx;
        source = "CHAINLINK_BASE_MAINNET_NAV";
        sourceLabel = `Chainlink Base NAV (${spec.baseMainnetB20Symbol})`;
      } else if (yahooPx && yahooPx > 0n) {
        liveAnswer = yahooPx;
        source = "LIVE_EQUITY_MARKET";
        sourceLabel = `Live Market Quote (${spec.equityTicker})`;
      }

      const livePriceUsd = liveAnswer ? Number(liveAnswer) / 1e8 : null;
      const deltaPct =
        livePriceUsd !== null && onchainPriceUsd > 0
          ? ((livePriceUsd - onchainPriceUsd) / onchainPriceUsd) * 100
          : null;

      return {
        spec,
        onchainAnswer,
        onchainPriceUsd,
        onchainUpdatedAtSec,
        liveAnswer,
        livePriceUsd,
        source,
        sourceLabel,
        deltaPct,
      };
    })
  );

  const feeds: LiveRelayFeedResult[] = [];
  let updatedCount = 0;

  // Broadcast sequentially to preserve nonce ordering on Base Sepolia
  for (const item of entries) {
    let synced = false;
    let txHash: Hex | undefined;
    let explorerUrl: string | undefined;
    let note: string | undefined;

    const absDeltaBps =
      item.deltaPct !== null ? Math.round(Math.abs(item.deltaPct) * 100) : 0;
    const needsSync =
      item.liveAnswer !== null &&
      item.liveAnswer > 0n &&
      (force || absDeltaBps >= minDeltaBps);

    if (syncOnchain && needsSync && item.liveAnswer) {
      if (!walletClient || !account) {
        note = "Relay signer not configured";
      } else {
        try {
          const encoded = encodeFunctionData({
            abi: AGGREGATOR_V3_ABI,
            functionName: "updateAnswer",
            args: [item.liveAnswer],
          });
          const dataWithBuilderCode = appendBuilderCodeSuffix(encoded);
          const hash = await walletClient.sendTransaction({
            account,
            chain: SUPPORTED_CHAIN,
            to: item.spec.sepoliaFeedAddress,
            data: dataWithBuilderCode,
          });
          await sepoliaClient.waitForTransactionReceipt({ hash, confirmations: 1 });
          synced = true;
          txHash = hash;
          explorerUrl = getTxExplorerUrl(hash);
          updatedCount += 1;
        } catch (err) {
          note = err instanceof Error ? err.message.slice(0, 120) : "Sync tx failed";
        }
      }
    } else if (item.liveAnswer !== null && !needsSync) {
      note = "In sync with live price";
    }

    feeds.push({
      symbol: item.spec.symbol,
      equityTicker: item.spec.equityTicker,
      sepoliaFeedAddress: item.spec.sepoliaFeedAddress,
      baseMainnetChainlinkFeed: item.spec.baseMainnetChainlinkFeed ?? null,
      source: item.source,
      sourceLabel: item.sourceLabel,
      livePriceUsd: item.livePriceUsd,
      onchainPriceUsd: synced && item.livePriceUsd !== null ? item.livePriceUsd : item.onchainPriceUsd,
      onchainUpdatedAt: synced
        ? new Date().toISOString()
        : new Date(item.onchainUpdatedAtSec * 1000).toISOString(),
      deltaPct: synced ? 0 : item.deltaPct,
      synced,
      txHash,
      explorerUrl,
      note,
    });
  }

  return {
    checkedAt: new Date().toISOString(),
    relaySignerConfigured: Boolean(account),
    updatedCount,
    feeds,
  };
}

export const SUPPORTED_RELAY_CHAIN_ID = BASE_SEPOLIA_CHAIN_ID;
