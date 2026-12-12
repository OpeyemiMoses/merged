import { buildRouteMetadata } from "@/lib/seo/metadata";

export const metadata = buildRouteMetadata({
  title: "Repay Agent | Merged",
  description:
    "Non-custodial onchain Repay Agent for Merged on Base. Repay loans on demand by command or arm 24/7 automatic Health Factor protection.",
  path: "/app/agent",
});

export default function AgentLayout({ children }: { children: React.ReactNode }) {
  return children;
}
