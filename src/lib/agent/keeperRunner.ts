import {
  createWalletClient,
  encodeFunctionData,
  http,
  parseAbiItem,
  type Address,
  type Hex,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import {
  createBaseSepoliaPublicClient,
  DEFAULT_BASE_SEPOLIA_RPC_URL,
  getTxExplorerUrl,
  SUPPORTED_CHAIN,
} from "@/config/chains";
import { BASE_SEPOLIA_CONFIG } from "@/config/contracts";
import { BASE_SEPOLIA_MARKETS, getMarketById } from "@/config/markets";
import { MergedRepayAgentAbi } from "@/lib/contracts/abis";
import { appendBuilderCodeSuffix } from "@/lib/contracts/builderCode";
import { formatHealthFactor, formatUsdc } from "@/lib/formatting/format";

const POLICY_UPDATED_EVENT = parseAbiItem(
  "event PolicyUpdated(bytes32 indexed marketId, address indexed borrower, bool enabled, uint256 triggerHealthFactorWad, uint256 targetHealthFactorWad, uint256 maxRepayPerTx, uint256 cooldownSeconds, bool repayFullOnTrigger)"
);

// Approximate block before MergedRepayAgent deployment so log scans are fast & reliable
const AGENT_DEPLOY_BLOCK = 70_600_000n;
const MAX_LOG_CHUNK = 45_000n;

export interface DiscoveredGuardPolicy {
  marketId: Hex;
  marketName: string;
  borrower: Address;
  enabled: boolean;
  eligible: boolean;
  statusCode: number;
  currentHealthFactor: string;
  triggerHealthFactor: string;
  targetHealthFactor: string;
  recommendedRepayUsdc: string;
  recommendedRepayRaw: string;
}

export interface KeeperExecutionResult {
  marketId: Hex;
  marketName: string;
  borrower: Address;
  txHash?: Hex;
  explorerUrl?: string;
  repaidFormatted: string;
  status: "executed" | "skipped" | "failed";
  reason?: string;
}

export interface KeeperRunSummary {
  scannedAt: string;
  keeperAddress: Address | null;
  keeperSignerConfigured: boolean;
  keeperEthBalance: string | null;
  armedPoliciesCount: number;
  eligibleCount: number;
  policies: DiscoveredGuardPolicy[];
  executions: KeeperExecutionResult[];
}

function getKeeperPrivateKey(): Hex | null {
  const raw =
    process.env.AGENT_KEEPER_PRIVATE_KEY?.trim() ||
    process.env.DEPLOYER_PRIVATE_KEY?.trim() ||
    "";
  if (!raw) return null;
  const normalized = raw.startsWith("0x") ? raw : `0x${raw}`;
  if (!/^0x[0-9a-fA-F]{64}$/.test(normalized)) return null;
  return normalized as Hex;
}

/**
 * Discovers all borrowers who ever configured an Auto-Repay Guard Policy by scanning
 * PolicyUpdated events on MergedRepayAgent in safe RPC chunks.
 */
async function discoverBorrowerMarketPairs(
  extraBorrowers: Address[] = []
): Promise<Array<{ marketId: Hex; borrower: Address }>> {
  const client = createBaseSepoliaPublicClient();
  const latestBlock = await client.getBlockNumber();
  const fromBlock = latestBlock > AGENT_DEPLOY_BLOCK ? AGENT_DEPLOY_BLOCK : 0n;

  const seen = new Map<string, { marketId: Hex; borrower: Address }>();

  for (const borrower of extraBorrowers) {
    for (const m of BASE_SEPOLIA_MARKETS) {
      seen.set(`${m.id.toLowerCase()}:${borrower.toLowerCase()}`, {
        marketId: m.id,
        borrower,
      });
    }
  }

  let cursor = fromBlock;
  while (cursor <= latestBlock) {
    const end = cursor + MAX_LOG_CHUNK - 1n < latestBlock ? cursor + MAX_LOG_CHUNK - 1n : latestBlock;
    try {
      const logs = await client.getLogs({
        address: BASE_SEPOLIA_CONFIG.contracts.repayAgent,
        event: POLICY_UPDATED_EVENT,
        fromBlock: cursor,
        toBlock: end,
      });
      for (const log of logs) {
        const marketId = log.args.marketId;
        const borrower = log.args.borrower;
        if (marketId && borrower) {
          seen.set(`${marketId.toLowerCase()}:${borrower.toLowerCase()}`, {
            marketId,
            borrower,
          });
        }
      }
    } catch {
      // Continue scanning subsequent chunks if one RPC range throttles
    }
    cursor = end + 1n;
  }

  return Array.from(seen.values());
}

/**
 * Runs one complete autonomous keeper scan (and optionally executes all eligible Auto-Repay Guards onchain).
 */
export async function runAutonomousKeeperCycle(options?: {
  executeEligible?: boolean;
  extraBorrowers?: Address[];
}): Promise<KeeperRunSummary> {
  const executeEligible = options?.executeEligible ?? false;
  const client = createBaseSepoliaPublicClient();
  const agentAddress = BASE_SEPOLIA_CONFIG.contracts.repayAgent;

  const keeperKey = getKeeperPrivateKey();
  const account = keeperKey ? privateKeyToAccount(keeperKey) : null;

  let keeperEthBalance: string | null = null;
  if (account) {
    try {
      const bal = await client.getBalance({ address: account.address });
      keeperEthBalance = `${(Number(bal) / 1e18).toFixed(6)} ETH`;
    } catch {
      keeperEthBalance = null;
    }
  }

  const pairs = await discoverBorrowerMarketPairs(options?.extraBorrowers ?? []);

  const evaluated = await Promise.all(
    pairs.map(async ({ marketId, borrower }) => {
      const market = getMarketById(marketId);
      const [policy, preview] = await Promise.all([
        client.readContract({
          address: agentAddress,
          abi: MergedRepayAgentAbi,
          functionName: "getPolicy",
          args: [marketId, borrower],
        }),
        client.readContract({
          address: agentAddress,
          abi: MergedRepayAgentAbi,
          functionName: "previewAutoRepay",
          args: [marketId, borrower],
        }),
      ]);

      return {
        marketId,
        marketName: market?.name ?? "Unknown Market",
        borrower,
        enabled: policy.enabled,
        eligible: preview[0],
        statusCode: Number(preview[1]),
        currentHealthFactor: formatHealthFactor(preview[2]),
        triggerHealthFactor: formatHealthFactor(policy.triggerHealthFactorWad),
        targetHealthFactor: policy.repayFullOnTrigger
          ? "Full Repay"
          : formatHealthFactor(policy.targetHealthFactorWad),
        recommendedRepayUsdc: formatUsdc(preview[3]),
        recommendedRepayRaw: preview[3].toString(),
      } satisfies DiscoveredGuardPolicy;
    })
  );

  const armedPolicies = evaluated.filter((p) => p.enabled);
  const eligiblePolicies = armedPolicies.filter((p) => p.eligible);
  const executions: KeeperExecutionResult[] = [];

  if (executeEligible && eligiblePolicies.length > 0) {
    if (!account) {
      for (const p of eligiblePolicies) {
        executions.push({
          marketId: p.marketId,
          marketName: p.marketName,
          borrower: p.borrower,
          repaidFormatted: p.recommendedRepayUsdc,
          status: "skipped",
          reason: "Keeper signer not configured (set AGENT_KEEPER_PRIVATE_KEY on server).",
        });
      }
    } else {
      const rpcUrl = process.env.BASE_SEPOLIA_RPC_URL || DEFAULT_BASE_SEPOLIA_RPC_URL;
      const walletClient = createWalletClient({
        account,
        chain: SUPPORTED_CHAIN,
        transport: http(rpcUrl),
      });

      for (const p of eligiblePolicies) {
        try {
          const calldata = appendBuilderCodeSuffix(
            encodeFunctionData({
              abi: MergedRepayAgentAbi,
              functionName: "executeAutoRepay",
              args: [p.marketId, p.borrower],
            })
          );

          const hash = await walletClient.sendTransaction({
            account,
            chain: SUPPORTED_CHAIN,
            to: agentAddress,
            data: calldata,
          });

          const receipt = await client.waitForTransactionReceipt({ hash });
          executions.push({
            marketId: p.marketId,
            marketName: p.marketName,
            borrower: p.borrower,
            txHash: hash,
            explorerUrl: getTxExplorerUrl(hash),
            repaidFormatted: p.recommendedRepayUsdc,
            status: receipt.status === "success" ? "executed" : "failed",
            reason: receipt.status === "success" ? undefined : "Transaction reverted onchain",
          });
        } catch (err) {
          executions.push({
            marketId: p.marketId,
            marketName: p.marketName,
            borrower: p.borrower,
            repaidFormatted: p.recommendedRepayUsdc,
            status: "failed",
            reason: err instanceof Error ? err.message.split("\n")[0] : "Execution failed",
          });
        }
      }
    }
  }

  return {
    scannedAt: new Date().toISOString(),
    keeperAddress: account?.address ?? null,
    keeperSignerConfigured: Boolean(account),
    keeperEthBalance,
    armedPoliciesCount: armedPolicies.length,
    eligibleCount: eligiblePolicies.length,
    policies: armedPolicies,
    executions,
  };
}
