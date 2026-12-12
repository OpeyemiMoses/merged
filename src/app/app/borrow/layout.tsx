import type React from "react";
import { buildRouteMetadata } from "@/lib/seo/metadata";

export const metadata = buildRouteMetadata({
  title: "Borrow USDC | Merged",
  description:
    "Deposit tokenized stock collateral and borrow USDC on Base with live Health Factor preview and no fixed repayment deadline.",
  path: "/app/borrow",
});

export default function BorrowLayout({ children }: { children: React.ReactNode }) {
  return children;
}
