import { isAddress, type Address } from "viem";
import { z } from "zod";
import rawBaseSepoliaConfig from "../../config/base-sepolia.json";
import { assertSupportedTestnetChain } from "./chains";

const addressSchema = z
  .string()
  .refine((val): val is Address => isAddress(val), "Invalid EVM address");

const baseSepoliaConfigSchema = z.object({
  chainId: z.number().int(),
  network: z.literal("base-sepolia"),
  explorerUrl: z.string().url(),
  posture: z.literal("testnet-prototype-unaudited"),
  notice: z.string().min(1),
  contracts: z.object({
    marketRegistry: addressSchema,
    oracleAdapter: addressSchema,
    interestRateModel: addressSchema,
    collateralVault: addressSchema,
    positionManager: addressSchema,
    liquidationEngine: addressSchema,
    protocolReserve: addressSchema,
    sequencerFeed: addressSchema,
    usdc: addressSchema,
    faucet: addressSchema,
    repayAgent: addressSchema,
  }),
  mockMarkets: z.object({
    mAAPL: addressSchema,
    mNVDA: addressSchema,
    mMSFT: addressSchema,
    mAMZN: addressSchema,
    mTSLA: addressSchema,
    mGOOGL: addressSchema,
    aaplFeed: addressSchema,
    nvdaFeed: addressSchema,
    msftFeed: addressSchema,
    amznFeed: addressSchema,
    tslaFeed: addressSchema,
    googlFeed: addressSchema,
    aaplPool: addressSchema,
    aaplVault: addressSchema,
    nvdaPool: addressSchema,
    nvdaVault: addressSchema,
    msftPool: addressSchema,
    msftVault: addressSchema,
    amznPool: addressSchema,
    amznVault: addressSchema,
    tslaPool: addressSchema,
    tslaVault: addressSchema,
    googlPool: addressSchema,
    googlVault: addressSchema,
    portfolioPool: addressSchema,
    portfolioVault: addressSchema,
  }),
});

export type BaseSepoliaDeploymentConfig = z.infer<typeof baseSepoliaConfigSchema>;

/**
 * Validated live Base Sepolia deployment configuration loaded from config/base-sepolia.json.
 * Fails loudly at startup if any address is missing or malformed — never invents addresses.
 */
export function loadBaseSepoliaConfig(): BaseSepoliaDeploymentConfig {
  const parsed = baseSepoliaConfigSchema.parse(rawBaseSepoliaConfig);
  assertSupportedTestnetChain(parsed.chainId);
  return parsed;
}

export const BASE_SEPOLIA_CONFIG: BaseSepoliaDeploymentConfig = loadBaseSepoliaConfig();
