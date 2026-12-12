import { http, createConfig } from "wagmi";
import { coinbaseWallet, injected } from "wagmi/connectors";
import { DEFAULT_BASE_SEPOLIA_RPC_URL, SUPPORTED_CHAIN } from "./chains";

const rpcUrl = process.env.NEXT_PUBLIC_BASE_SEPOLIA_RPC_URL || DEFAULT_BASE_SEPOLIA_RPC_URL;

export const wagmiConfig = createConfig({
  chains: [SUPPORTED_CHAIN],
  connectors: [
    injected({ shimDisconnect: true }),
    coinbaseWallet({
      appName: "Merged",
      preference: "all",
    }),
  ],
  transports: {
    [SUPPORTED_CHAIN.id]: http(rpcUrl),
  },
  ssr: true,
});
