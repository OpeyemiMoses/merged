import type React from "react";
import { buildRouteMetadata } from "@/lib/seo/metadata";

export const metadata = buildRouteMetadata({
  title: "Protocol Overview | Merged",
  description:
    "Live onchain liquidity on Base, isolated stock markets, and unified portfolio lending overview on Merged.",
  path: "/app/overview",
});

export default function OverviewLayout({ children }: { children: React.ReactNode }) {
  return children;
}
