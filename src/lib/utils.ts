import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { Address } from "viem";
import { BASE_SEPOLIA_CONFIG } from "@/config/contracts";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function shortenAddress(addr: string, chars = 4): string {
  if (addr.length < chars * 2 + 4) return addr;
  return `${addr.slice(0, chars + 2)}…${addr.slice(-chars)}`;
}

export function getMascotForSymbol(symbol: string): string {
  const s = symbol.toUpperCase().replace(/^M/, "");
  if (s === "AAPL") return "/brand/mascots/mascot-aapl.png";
  if (s === "NVDA") return "/brand/mascots/mascot-nvda.png";
  if (s === "MSFT") return "/brand/mascots/mascot-msft.png";
  if (s === "AMZN") return "/brand/mascots/mascot-amzn.png";
  if (s === "TSLA") return "/brand/mascots/mascot-tsla.png";
  return "/brand/mascots/mascot-msft.png";
}

export function getMascotForTokenAddress(address: Address | null): string {
  if (!address) return "/brand/mascots/mascot-msft.png";
  const lower = address.toLowerCase();
  if (lower === BASE_SEPOLIA_CONFIG.mockMarkets.mAAPL.toLowerCase()) {
    return "/brand/mascots/mascot-aapl.png";
  }
  if (lower === BASE_SEPOLIA_CONFIG.mockMarkets.mNVDA.toLowerCase()) {
    return "/brand/mascots/mascot-nvda.png";
  }
  return "/brand/mascots/mascot-msft.png";
}
