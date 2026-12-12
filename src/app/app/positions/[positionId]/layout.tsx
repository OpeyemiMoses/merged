import type React from "react";
import { buildRouteMetadata } from "@/lib/seo/metadata";

export const metadata = buildRouteMetadata({
  title: "Manage Position | Merged",
  description:
    "Monitor live Health Factor and liquidation price, repay USDC debt, add collateral, or withdraw shares on Merged.",
  path: "/app/portfolio",
});

export default function PositionDetailLayout({ children }: { children: React.ReactNode }) {
  return children;
}
