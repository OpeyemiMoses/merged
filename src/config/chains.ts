import { baseSepolia } from "viem/chains";
import { createPublicClient, http } from "viem";

export type MergedPublicClient = ReturnType<typeof createBaseSepoliaPublicClient>;

export const BASE_SEPOLIA_CHAIN_ID = 84532;
export const BASE_MAINNET_CHAIN_ID = 8453;

export const DEFAULT_BASE_SEPOLIA_RPC_URL = "https://base-sepolia-rpc.publicnode.com";
export const BASE_SEPOLIA_EXPLORER_URL = "https://sepolia.basescan.org";

export const SUPPORTED_CHAIN = {
  ...baseSepolia,
  rpcUrls: {
    default: {
      http: [DEFAULT_BASE_SEPOLIA_RPC_URL],
    },
  },
} as const;

/**
 * Hard safety boundary matching blueprint Section 0 & Section 16:
 * Never permit unaudited mainnet lending execution.
 */
export function assertSupportedTestnetChain(chainId: number): void {
  if (chainId === BASE_MAINNET_CHAIN_ID) {
    throw new Error(
      "SAFETY BLOCK: Base Mainnet (8453) is disabled for this unaudited hackathon prototype. Use Base Sepolia (84532)."
    );
  }
  if (chainId !== BASE_SEPOLIA_CHAIN_ID) {
    throw new Error(`Unsupported chainId ${chainId}. Expected Base Sepolia (${BASE_SEPOLIA_CHAIN_ID}).`);
  }
}

export function getBaseSepoliaRpcUrl(): string {
  return process.env.BASE_SEPOLIA_RPC_URL || process.env.NEXT_PUBLIC_BASE_SEPOLIA_RPC_URL || DEFAULT_BASE_SEPOLIA_RPC_URL;
}

export function createBaseSepoliaPublicClient(rpcUrl?: string) {
  const url = rpcUrl ?? getBaseSepoliaRpcUrl();
  return createPublicClient({
    chain: baseSepolia,
    transport: http(url, {
      retryCount: 3,
      retryDelay: 500,
    }),
  });
}

export function getTxExplorerUrl(txHash: string): string {
  return `${BASE_SEPOLIA_EXPLORER_URL}/tx/${txHash}`;
}

export function getAddressExplorerUrl(address: string): string {
  return `${BASE_SEPOLIA_EXPLORER_URL}/address/${address}`;
}
