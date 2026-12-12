import type React from "react";
import { buildRouteMetadata } from "@/lib/seo/metadata";

export const metadata = buildRouteMetadata({
  title: "Your Activity | Merged",
  description:
    "View your confirmed deposits, borrows, repayments, and withdrawals on Base Sepolia with direct BaseScan links.",
  path: "/app/activity",
});

export default function ActivityLayout({ children }: { children: React.ReactNode }) {
  return children;
}
