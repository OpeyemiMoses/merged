import type React from "react";
import type { Metadata } from "next";
import { BASE_SEPOLIA_MARKETS } from "@/config/markets";
import { buildRouteMetadata } from "@/lib/seo/metadata";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ marketId: string }>;
}): Promise<Metadata> {
  const { marketId } = await params;
  const market = BASE_SEPOLIA_MARKETS.find(
    (m) => m.key === marketId || m.id.toLowerCase() === marketId.toLowerCase()
  );
  const name = market?.name ?? "Market Details";

  return buildRouteMetadata({
    title: `${name} | Merged`,
    description: `Inspect live liquidity, variable interest rates, collateral limits, and live price feeds for ${name} on Merged.`,
    path: `/app/markets/${marketId}`,
    section: market?.marketType === "PORTFOLIO" ? "Unified Portfolio" : "Isolated Market",
  });
}

export default function MarketDetailLayout({ children }: { children: React.ReactNode }) {
  return children;
}
