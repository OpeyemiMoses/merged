import { http, createConfig } from "wagmi";
import { coinbaseWallet, injected } from "wagmi/connectors";
import { DEFAULT_BASE_SEPOLIA_RPC_URL, SUPPORTED_CHAIN } from "./chains";

const rpcUrl = process.env.NEXT_PUBLIC_BASE_SEPOLIA_RPC_URL || DEFAULT_BASE_SEPOLIA_RPC_URL;
const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://merged-web-production-84af5b79.up.railway.app"
).replace(/\/+$/, "");

export const wagmiConfig = createConfig({
  chains: [SUPPORTED_CHAIN],
  connectors: [
    injected({ shimDisconnect: true }),
    coinbaseWallet({
      appName: "Merged",
      appLogoUrl: `${siteUrl}/brand/favicon.png`,
      preference: "all",
    }),
  ],
  transports: {
    [SUPPORTED_CHAIN.id]: http(rpcUrl),
  },
  ssr: true,
});
