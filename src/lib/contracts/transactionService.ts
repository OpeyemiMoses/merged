import { encodeFunctionData, type Address, type Hex } from "viem";
import { isAllowlistedAddress } from "../../config/assets";
import { assertSupportedTestnetChain, BASE_SEPOLIA_CHAIN_ID } from "../../config/chains";
import { BASE_SEPOLIA_CONFIG } from "../../config/contracts";
import { getMarketById } from "../../config/markets";
import {
  IB20TokenAbi,
  LiquidationEngineAbi,
  MergedTestnetFaucetAbi,
  PositionManagerAbi,
  SupplyVaultAbi,
} from "./abis";

export interface PreparedTransaction {
  chainId: number;
  to: Address;
  data: Hex;
  description: string;
}

function assertPositiveAmount(amount: bigint, label: string): void {
  if (amount <= 0n) {
    throw new Error(`${label} must be greater than zero`);
  }
}

export function buildErc20ApproveTx(params: {
  chainId?: number;
  tokenAddress: Address;
  spender: Address;
  amount: bigint;
}): PreparedTransaction {
  const chainId = params.chainId ?? BASE_SEPOLIA_CHAIN_ID;
  assertSupportedTestnetChain(chainId);
  assertPositiveAmount(params.amount, "Approval amount");

  return {
    chainId,
    to: params.tokenAddress,
    data: encodeFunctionData({
      abi: IB20TokenAbi,
      functionName: "approve",
      args: [params.spender, params.amount],
    }),
    description: `Approve spender ${params.spender} on token ${params.tokenAddress}`,
  };
}

export function buildDepositCollateralTx(params: {
  chainId?: number;
  marketId: Hex;
  tokenAddress: Address;
  rawAmount: bigint;
}): PreparedTransaction {
  const chainId = params.chainId ?? BASE_SEPOLIA_CHAIN_ID;
  assertSupportedTestnetChain(chainId);
  assertPositiveAmount(params.rawAmount, "Collateral deposit amount");

  if (!isAllowlistedAddress(params.tokenAddress)) {
    throw new Error(`Rejected non-allowlisted collateral address: ${params.tokenAddress}`);
  }
  const market = getMarketById(params.marketId);
  if (!market) throw new Error(`Unknown marketId: ${params.marketId}`);

  return {
    chainId,
    to: BASE_SEPOLIA_CONFIG.contracts.positionManager,
    data: encodeFunctionData({
      abi: PositionManagerAbi,
      functionName: "depositCollateral",
      args: [params.marketId, params.tokenAddress, params.rawAmount],
    }),
    description: `Deposit collateral into ${market.name}`,
  };
}

export function buildWithdrawCollateralTx(params: {
  chainId?: number;
  marketId: Hex;
  tokenAddress: Address;
  rawAmount: bigint;
}): PreparedTransaction {
  const chainId = params.chainId ?? BASE_SEPOLIA_CHAIN_ID;
  assertSupportedTestnetChain(chainId);
  assertPositiveAmount(params.rawAmount, "Collateral withdrawal amount");

  const market = getMarketById(params.marketId);
  if (!market) throw new Error(`Unknown marketId: ${params.marketId}`);

  return {
    chainId,
    to: BASE_SEPOLIA_CONFIG.contracts.positionManager,
    data: encodeFunctionData({
      abi: PositionManagerAbi,
      functionName: "withdrawCollateral",
      args: [params.marketId, params.tokenAddress, params.rawAmount],
    }),
    description: `Withdraw collateral from ${market.name}`,
  };
}

export function buildBorrowTx(params: {
  chainId?: number;
  marketId: Hex;
  assets: bigint;
}): PreparedTransaction {
  const chainId = params.chainId ?? BASE_SEPOLIA_CHAIN_ID;
  assertSupportedTestnetChain(chainId);
  assertPositiveAmount(params.assets, "Borrow amount");

  const market = getMarketById(params.marketId);
  if (!market) throw new Error(`Unknown marketId: ${params.marketId}`);

  return {
    chainId,
    to: BASE_SEPOLIA_CONFIG.contracts.positionManager,
    data: encodeFunctionData({
      abi: PositionManagerAbi,
      functionName: "borrow",
      args: [params.marketId, params.assets],
    }),
    description: `Borrow USDC from ${market.name}`,
  };
}

export function buildRepayTx(params: {
  chainId?: number;
  marketId: Hex;
  assets: bigint;
  repayMax?: boolean;
}): PreparedTransaction {
  const chainId = params.chainId ?? BASE_SEPOLIA_CHAIN_ID;
  assertSupportedTestnetChain(chainId);
  const market = getMarketById(params.marketId);
  if (!market) throw new Error(`Unknown marketId: ${params.marketId}`);

  if (params.repayMax) {
    return {
      chainId,
      to: BASE_SEPOLIA_CONFIG.contracts.positionManager,
      data: encodeFunctionData({
        abi: PositionManagerAbi,
        functionName: "repayMax",
        args: [params.marketId],
      }),
      description: `Repay full debt (close loan) in ${market.name}`,
    };
  }

  assertPositiveAmount(params.assets, "Repay amount");
  return {
    chainId,
    to: BASE_SEPOLIA_CONFIG.contracts.positionManager,
    data: encodeFunctionData({
      abi: PositionManagerAbi,
      functionName: "repay",
      args: [params.marketId, params.assets],
    }),
    description: `Repay USDC in ${market.name}`,
  };
}

export function buildSupplyDepositTx(params: {
  chainId?: number;
  marketId: Hex;
  assets: bigint;
  receiver: Address;
}): PreparedTransaction {
  const chainId = params.chainId ?? BASE_SEPOLIA_CHAIN_ID;
  assertSupportedTestnetChain(chainId);
  assertPositiveAmount(params.assets, "Supply deposit amount");

  const market = getMarketById(params.marketId);
  if (!market) throw new Error(`Unknown marketId: ${params.marketId}`);

  return {
    chainId,
    to: market.supplyVaultAddress,
    data: encodeFunctionData({
      abi: SupplyVaultAbi,
      functionName: "deposit",
      args: [params.assets, params.receiver],
    }),
    description: `Supply USDC to ${market.name} vault`,
  };
}

export function buildSupplyWithdrawTx(params: {
  chainId?: number;
  marketId: Hex;
  assets: bigint;
  receiver: Address;
  owner: Address;
}): PreparedTransaction {
  const chainId = params.chainId ?? BASE_SEPOLIA_CHAIN_ID;
  assertSupportedTestnetChain(chainId);
  assertPositiveAmount(params.assets, "Supply withdrawal amount");

  const market = getMarketById(params.marketId);
  if (!market) throw new Error(`Unknown marketId: ${params.marketId}`);

  return {
    chainId,
    to: market.supplyVaultAddress,
    data: encodeFunctionData({
      abi: SupplyVaultAbi,
      functionName: "withdraw",
      args: [params.assets, params.receiver, params.owner],
    }),
    description: `Withdraw USDC from ${market.name} vault`,
  };
}

export function buildFaucetClaimTx(params?: { chainId?: number }): PreparedTransaction {
  const chainId = params?.chainId ?? BASE_SEPOLIA_CHAIN_ID;
  assertSupportedTestnetChain(chainId);

  return {
    chainId,
    to: BASE_SEPOLIA_CONFIG.contracts.faucet,
    data: encodeFunctionData({
      abi: MergedTestnetFaucetAbi,
      functionName: "claimBundle",
    }),
    description: "Mint 10,000 mUSDC, 50 mAAPL, and 50 mNVDA",
  };
}

export function buildLiquidateTx(params: {
  chainId?: number;
  marketId: Hex;
  borrower: Address;
  collateralToken: Address;
  repayAmount: bigint;
  minCollateralSeized: bigint;
}): PreparedTransaction {
  const chainId = params.chainId ?? BASE_SEPOLIA_CHAIN_ID;
  assertSupportedTestnetChain(chainId);
  assertPositiveAmount(params.repayAmount, "Liquidation repay amount");

  return {
    chainId,
    to: BASE_SEPOLIA_CONFIG.contracts.liquidationEngine,
    data: encodeFunctionData({
      abi: LiquidationEngineAbi,
      functionName: "liquidate",
      args: [
        params.marketId,
        params.borrower,
        params.collateralToken,
        params.repayAmount,
        params.minCollateralSeized,
      ],
    }),
    description: `Liquidate unhealthy position for ${params.borrower}`,
  };
}
