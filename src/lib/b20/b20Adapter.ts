import { parseAbi, type Address } from "viem";
import type { MergedPublicClient } from "../../config/chains";
import type { B20TokenSnapshot, B20UserBalance } from "../../types/protocol";
import { IB20TokenAbi, MockB20TokenAbi } from "../contracts/abis";
import { WAD } from "../risk/riskEngine";

/**
 * Official Base B20 / ERC-8056 UI-balance interface used by live Coinbase Tokenized Stocks.
 */
const ERC8056_UI_BALANCE_ABI = parseAbi([
  "function balanceOfUI(address account) view returns (uint256)",
]);

/**
 * Pure BigInt helper mirroring Solidity IB20Token.toScaledBalance (floor rounding).
 */
export function convertRawToScaled(rawAmount: bigint, multiplierWad: bigint): bigint {
  if (rawAmount === 0n || multiplierWad === 0n) return 0n;
  return (rawAmount * multiplierWad) / WAD;
}

/**
 * Pure BigInt helper mirroring Solidity IB20Token.toRawBalance (floor rounding).
 */
export function convertScaledToRaw(scaledAmount: bigint, multiplierWad: bigint): bigint {
  if (scaledAmount === 0n || multiplierWad === 0n) return 0n;
  return (scaledAmount * WAD) / multiplierWad;
}

/**
 * Reads ERC-20 + B20 corporate-action multiplier metadata and optional test-asset / pause flags.
 * Never assumes every token implements optional mock methods or succeeds on transfer.
 */
export async function readB20TokenSnapshot(
  client: MergedPublicClient,
  tokenAddress: Address
): Promise<B20TokenSnapshot> {
  const [symbol, name, decimals] = await Promise.all([
    client.readContract({ address: tokenAddress, abi: IB20TokenAbi, functionName: "symbol" }),
    client.readContract({ address: tokenAddress, abi: IB20TokenAbi, functionName: "name" }),
    client.readContract({ address: tokenAddress, abi: IB20TokenAbi, functionName: "decimals" }),
  ]);

  let multiplierWad = WAD;
  let isB20Compliant = false;
  try {
    multiplierWad = await client.readContract({
      address: tokenAddress,
      abi: IB20TokenAbi,
      functionName: "multiplier",
    });
    // Also verify toScaledBalance responds cleanly
    await client.readContract({
      address: tokenAddress,
      abi: IB20TokenAbi,
      functionName: "toScaledBalance",
      args: [WAD],
    });
    isB20Compliant = multiplierWad > 0n;
  } catch {
    multiplierWad = WAD;
    isB20Compliant = false;
  }

  let isTestAsset = false;
  let disclaimer: string | null = null;
  let transfersPaused = false;

  try {
    isTestAsset = await client.readContract({
      address: tokenAddress,
      abi: MockB20TokenAbi,
      functionName: "IS_TEST_ASSET",
    });
  } catch {
    isTestAsset = false;
  }

  try {
    disclaimer = await client.readContract({
      address: tokenAddress,
      abi: MockB20TokenAbi,
      functionName: "DISCLAIMER",
    });
  } catch {
    disclaimer = null;
  }

  try {
    transfersPaused = await client.readContract({
      address: tokenAddress,
      abi: MockB20TokenAbi,
      functionName: "transfersPaused",
    });
  } catch {
    transfersPaused = false;
  }

  return {
    address: tokenAddress,
    symbol,
    name,
    decimals: Number(decimals),
    multiplierWad,
    isB20Compliant,
    isTestAsset,
    disclaimer,
    transfersPaused,
  };
}

/**
 * Reads a user's raw ERC-20 balance and share-equivalent B20 balance.
 */
export async function readB20UserBalance(
  client: MergedPublicClient,
  tokenAddress: Address,
  userAddress: Address
): Promise<B20UserBalance> {
  const [rawBalance, decimals] = await Promise.all([
    client.readContract({
      address: tokenAddress,
      abi: IB20TokenAbi,
      functionName: "balanceOf",
      args: [userAddress],
    }),
    client.readContract({
      address: tokenAddress,
      abi: IB20TokenAbi,
      functionName: "decimals",
    }),
  ]);

  let multiplierWad = WAD;
  let scaledBalance = rawBalance;

  // Prefer official ERC-8056 `balanceOfUI` (live Coinbase B20 standard), then fall back to `scaledBalanceOf`
  try {
    const mult = await client.readContract({
      address: tokenAddress,
      abi: IB20TokenAbi,
      functionName: "multiplier",
    });
    multiplierWad = mult > 0n ? mult : WAD;
  } catch {
    multiplierWad = WAD;
  }

  try {
    scaledBalance = await client.readContract({
      address: tokenAddress,
      abi: ERC8056_UI_BALANCE_ABI,
      functionName: "balanceOfUI",
      args: [userAddress],
    });
  } catch {
    try {
      scaledBalance = await client.readContract({
        address: tokenAddress,
        abi: IB20TokenAbi,
        functionName: "scaledBalanceOf",
        args: [userAddress],
      });
    } catch {
      scaledBalance = convertRawToScaled(rawBalance, multiplierWad);
    }
  }

  return {
    tokenAddress,
    rawBalance,
    scaledBalance,
    multiplierWad,
    decimals: Number(decimals),
  };
}

/**
 * Checks whether a B20 token's transfer policy currently blocks transfers for `userAddress`.
 */
export async function readB20TransferPolicyStatus(
  client: MergedPublicClient,
  tokenAddress: Address,
  userAddress: Address
): Promise<{ transfersPaused: boolean; addressBlocked: boolean }> {
  let transfersPaused = false;
  let addressBlocked = false;

  try {
    transfersPaused = await client.readContract({
      address: tokenAddress,
      abi: MockB20TokenAbi,
      functionName: "transfersPaused",
    });
  } catch {
    transfersPaused = false;
  }

  try {
    addressBlocked = await client.readContract({
      address: tokenAddress,
      abi: MockB20TokenAbi,
      functionName: "transferBlocked",
      args: [userAddress],
    });
  } catch {
    addressBlocked = false;
  }

  return { transfersPaused, addressBlocked };
}
