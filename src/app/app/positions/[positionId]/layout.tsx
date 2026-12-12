import type React from "react";
import type { Metadata } from "next";
import { BASE_SEPOLIA_MARKETS } from "@/config/markets";
import { buildRouteMetadata } from "@/lib/seo/metadata";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ positionId: string }>;
}): Promise<Metadata> {
  const { positionId } = await params;
  const market = BASE_SEPOLIA_MARKETS.find(
    (m) => m.key === positionId || m.id.toLowerCase() === positionId.toLowerCase()
  );
  const name = market ? `${market.name} Position` : "Manage Position";

  return buildRouteMetadata({
    title: `${name} | Merged`,
    description:
      "Monitor live Health Factor and liquidation price, repay USDC debt, add collateral, or withdraw shares on Merged.",
    path: `/app/positions/${positionId}`,
    section: "Position",
  });
}

export default function PositionDetailLayout({ children }: { children: React.ReactNode }) {
  return children;
}
