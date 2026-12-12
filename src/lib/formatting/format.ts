import { formatUnits } from "viem";
import { MAX_UINT256 } from "../risk/riskEngine";

export function formatUsdc(amount: bigint, fractionDigits = 2): string {
  const num = Number(formatUnits(amount, 6));
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(num);
}

export function formatWadUsd(amountWad: bigint, fractionDigits = 2): string {
  const num = Number(formatUnits(amountWad, 18));
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(num);
}

export function formatRayPercent(rateRay: bigint, fractionDigits = 2): string {
  const pct = (Number(rateRay) / 1e27) * 100;
  return `${pct.toFixed(fractionDigits)}%`;
}

export function formatBpsPercent(bps: number, fractionDigits = 2): string {
  return `${(bps / 100).toFixed(fractionDigits)}%`;
}

export function formatHealthFactor(hfWad: bigint): string {
  if (hfWad === MAX_UINT256) return "∞";
  const num = Number(formatUnits(hfWad, 18));
  return num.toFixed(2);
}

export function formatMultiplier(multiplierWad: bigint): string {
  const num = Number(formatUnits(multiplierWad, 18));
  return `${num.toFixed(4)}x`;
}
