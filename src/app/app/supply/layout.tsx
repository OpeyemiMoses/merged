import type React from "react";
import { buildRouteMetadata } from "@/lib/seo/metadata";

export const metadata = buildRouteMetadata({
  title: "Supply USDC | Merged",
  description:
    "Supply USDC into isolated or unified lending vaults on Merged to earn realized variable borrower interest.",
  path: "/app/supply",
});

export default function SupplyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
