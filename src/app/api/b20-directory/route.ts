import { NextResponse } from "next/server";

const COINBASE_STOCKS_API =
  process.env.BASE_TOKENIZED_STOCKS_API_URL?.trim() ||
  "https://api.coinbase.com/v1/tokenized-stocks";

export interface CoinbaseB20TokenRecord {
  contractAddress: string;
  symbol: string;
  name: string;
  decimals: number;
  iconUrl: string | null;
  totalSupply: number;
  isin: string | null;
  multiplier: number;
  navFeedAddress: string | null;
  prospectusUrl: string;
}

export interface CoinbaseCorporateActionRecord {
  id: string;
  contractAddress: string;
  symbol: string;
  description: string;
  status: string;
  announcedAt: string;
}

export interface B20DirectoryPayload {
  source: string;
  fetchedAt: string;
  totalTokens: number;
  navFeedCount: number;
  corporateActionCount: number;
  tokens: CoinbaseB20TokenRecord[];
  corporateActions: CoinbaseCorporateActionRecord[];
}

interface RawToken {
  contract_address?: string;
  symbol?: string;
  name?: string;
  decimals?: number;
  icon_url?: string;
  total_supply?: number;
  isin?: string;
  multiplier?: number;
}

interface RawNavFeed {
  contract_address?: string;
  nav_feed_address?: string;
}

interface RawCorpAction {
  id?: string;
  contract_address?: string;
  symbol?: string;
  description?: string;
  status?: string;
  announced_at?: string;
}

export async function GET() {
  try {
    const fetchOpts: RequestInit = {
      headers: { Accept: "application/json" },
      next: { revalidate: 300 },
    };

    const [tokensRes, navRes, caRes] = await Promise.all([
      fetch(COINBASE_STOCKS_API, fetchOpts),
      fetch(`${COINBASE_STOCKS_API}/nav-feeds`, fetchOpts),
      fetch(`${COINBASE_STOCKS_API}/corporate-actions`, fetchOpts),
    ]);

    if (!tokensRes.ok) {
      throw new Error(`Tokenized Stocks API returned HTTP ${tokensRes.status}`);
    }

    const tokensJson = (await tokensRes.json()) as { tokens?: RawToken[] };
    const navJson = navRes.ok
      ? ((await navRes.json()) as { nav_feeds?: RawNavFeed[] })
      : { nav_feeds: [] };
    const caJson = caRes.ok
      ? ((await caRes.json()) as { corporate_actions?: RawCorpAction[] })
      : { corporate_actions: [] };

    const navMap = new Map<string, string>();
    for (const nf of navJson.nav_feeds ?? []) {
      if (nf.contract_address && nf.nav_feed_address) {
        navMap.set(nf.contract_address.toLowerCase(), nf.nav_feed_address);
      }
    }

    const tokens: CoinbaseB20TokenRecord[] = (tokensJson.tokens ?? [])
      .filter((t): t is RawToken & { contract_address: string; symbol: string; name: string } =>
        Boolean(t.contract_address && t.symbol && t.name)
      )
      .map((t) => ({
        contractAddress: t.contract_address,
        symbol: t.symbol,
        name: t.name,
        decimals: typeof t.decimals === "number" ? t.decimals : 8,
        iconUrl: t.icon_url ?? null,
        totalSupply: typeof t.total_supply === "number" ? t.total_supply : 0,
        isin: t.isin ?? null,
        multiplier: typeof t.multiplier === "number" ? t.multiplier : 1,
        navFeedAddress: navMap.get(t.contract_address.toLowerCase()) ?? null,
        prospectusUrl: `${COINBASE_STOCKS_API}/prospectus/${encodeURIComponent(t.symbol)}`,
      }))
      .sort((a, b) => {
        // Prioritize stocks that already have live Chainlink NAV feeds, then highest supply
        if (Boolean(a.navFeedAddress) !== Boolean(b.navFeedAddress)) {
          return a.navFeedAddress ? -1 : 1;
        }
        return b.totalSupply - a.totalSupply;
      });

    const corporateActions: CoinbaseCorporateActionRecord[] = (caJson.corporate_actions ?? [])
      .filter((c): c is RawCorpAction & { id: string; symbol: string; description: string } =>
        Boolean(c.id && c.symbol && c.description)
      )
      .slice(0, 12)
      .map((c) => ({
        id: c.id,
        contractAddress: c.contract_address ?? "",
        symbol: c.symbol,
        description: c.description,
        status: (c.status ?? "ANNOUNCED")
          .replace("CORPORATE_ACTION_STATUS_", "")
          .replace(/_/g, " "),
        announcedAt: c.announced_at ?? "",
      }));

    const payload: B20DirectoryPayload = {
      source: COINBASE_STOCKS_API,
      fetchedAt: new Date().toISOString(),
      totalTokens: tokens.length,
      navFeedCount: navMap.size,
      corporateActionCount: (caJson.corporate_actions ?? []).length,
      tokens,
      corporateActions,
    };

    return NextResponse.json(payload, {
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unable to load Base B20 directory";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
