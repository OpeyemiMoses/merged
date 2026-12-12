import type React from "react";
import { buildRouteMetadata } from "@/lib/seo/metadata";

export const metadata = buildRouteMetadata({
  title: "Your Portfolio | Merged",
  description:
    "Track your supplied USDC vaults, locked stock collateral, active debt, and available borrowing capacity on Merged.",
  path: "/app/portfolio",
});

export default function PortfolioLayout({ children }: { children: React.ReactNode }) {
  return children;
}
