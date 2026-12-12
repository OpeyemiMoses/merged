import type React from "react";
import { buildRouteMetadata } from "@/lib/seo/metadata";

export const metadata = buildRouteMetadata({
  title: "Market Details | Merged",
  description:
    "Inspect live pool liquidity, interest rate curves, risk parameters, and price feeds on Merged.",
  path: "/app/markets",
});

export default function MarketDetailLayout({ children }: { children: React.ReactNode }) {
  return children;
}
