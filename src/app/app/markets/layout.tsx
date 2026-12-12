import type React from "react";
import { buildRouteMetadata } from "@/lib/seo/metadata";

export const metadata = buildRouteMetadata({
  title: "Lending Markets | Merged",
  description:
    "Compare isolated single-stock pools, unified portfolio credit, live APRs, and permissionless liquidations on Merged.",
  path: "/app/markets",
});

export default function MarketsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
