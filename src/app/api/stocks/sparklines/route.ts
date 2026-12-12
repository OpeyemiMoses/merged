import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export interface StockSparklineItem {
  ticker: string;
  price: number | null;
  previousClose: number | null;
  changePct: number | null;
  direction: "up" | "down" | "flat";
  points: number[];
}

const TICKERS = ["AAPL", "NVDA", "MSFT", "AMZN", "TSLA", "GOOGL"] as const;

let cached: { at: number; data: Record<string, StockSparklineItem> } | null = null;
const CACHE_TTL_MS = 120_000;

async function fetchOneSparkline(ticker: string): Promise<StockSparklineItem> {
  try {
    const res = await fetch(
      `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(ticker)}?range=5d&interval=1h`,
      {
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; MergedProtocol/1.0)",
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(8_000),
        cache: "no-store",
      }
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const json = (await res.json()) as {
      chart?: {
        result?: Array<{
          meta?: { regularMarketPrice?: number; chartPreviousClose?: number; previousClose?: number };
          indicators?: { quote?: Array<{ close?: Array<number | null> }> };
        }>;
      };
    };

    const result = json.chart?.result?.[0];
    const meta = result?.meta;
    const rawCloses = (result?.indicators?.quote?.[0]?.close ?? []).filter(
      (v): v is number => typeof v === "number" && Number.isFinite(v) && v > 0
    );

    // Sample down to ~18 clean points preserving exact start & end trend
    const maxPts = 18;
    let points: number[] = [];
    if (rawCloses.length <= maxPts) {
      points = rawCloses;
    } else {
      const step = (rawCloses.length - 1) / (maxPts - 1);
      for (let i = 0; i < maxPts; i++) {
        points.push(rawCloses[Math.round(i * step)]!);
      }
    }

    const price =
      typeof meta?.regularMarketPrice === "number"
        ? meta.regularMarketPrice
        : points.length > 0
          ? points[points.length - 1]!
          : null;

    // Compare current price against the prior close (or start of window if unavailable)
    const baseline =
      typeof meta?.previousClose === "number"
        ? meta.previousClose
        : typeof meta?.chartPreviousClose === "number"
          ? meta.chartPreviousClose
          : points.length > 1
            ? points[0]!
            : null;

    const changePct =
      price !== null && baseline !== null && baseline > 0
        ? ((price - baseline) / baseline) * 100
        : null;

    const direction: "up" | "down" | "flat" =
      changePct === null ? "flat" : changePct > 0.01 ? "up" : changePct < -0.01 ? "down" : "flat";

    return {
      ticker,
      price,
      previousClose: baseline,
      changePct,
      direction,
      points,
    };
  } catch {
    return {
      ticker,
      price: null,
      previousClose: null,
      changePct: null,
      direction: "flat",
      points: [],
    };
  }
}

export async function GET() {
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) {
    return NextResponse.json(
      { fetchedAt: new Date(cached.at).toISOString(), items: cached.data },
      { status: 200 }
    );
  }

  const list = await Promise.all(TICKERS.map((t) => fetchOneSparkline(t)));
  const map: Record<string, StockSparklineItem> = {};
  for (const item of list) {
    map[item.ticker] = item;
  }

  cached = { at: Date.now(), data: map };
  return NextResponse.json(
    { fetchedAt: new Date(cached.at).toISOString(), items: map },
    { status: 200 }
  );
}
