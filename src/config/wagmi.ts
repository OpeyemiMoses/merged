import { http, createConfig } from "wagmi";
import { baseSepolia } from "wagmi/chains";
import { coinbaseWallet, injected } from "wagmi/connectors";
import { DEFAULT_BASE_SEPOLIA_RPC_URL } from "./chains";

const rpcUrl = process.env.NEXT_PUBLIC_BASE_SEPOLIA_RPC_URL || DEFAULT_BASE_SEPOLIA_RPC_URL;

export const wagmiConfig = createConfig({
  chains: [baseSepolia],
  connectors: [
    injected({ shimDisconnect: true }),
    coinbaseWallet({
      appName: "Merged (Base Sepolia)",
      preference: "all",
    }),
  ],
  transports: {
    [baseSepolia.id]: http(rpcUrl),
  },
  ssr: true,
});
