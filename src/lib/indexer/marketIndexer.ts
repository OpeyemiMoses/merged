import { parseAbiItem, type Address, type Hex } from "viem";
import { getTxExplorerUrl, type MergedPublicClient } from "../../config/chains";
import { BASE_SEPOLIA_CONFIG } from "../../config/contracts";
import { BASE_SEPOLIA_MARKETS } from "../../config/markets";
import type { ProtocolActivityEvent } from "../../types/protocol";

const EVENTS = {
  positionDeposit: parseAbiItem(
    "event PositionCollateralDeposited(bytes32 indexed marketId, address indexed user, address indexed token, uint256 rawAmount)"
  ),
  positionWithdraw: parseAbiItem(
    "event PositionCollateralWithdrawn(bytes32 indexed marketId, address indexed user, address indexed token, uint256 rawAmount)"
  ),
  positionBorrow: parseAbiItem(
    "event PositionBorrowed(bytes32 indexed marketId, address indexed user, uint256 assets, uint256 newDebtAssets)"
  ),
  positionRepay: parseAbiItem(
    "event PositionRepaid(bytes32 indexed marketId, address indexed payer, address indexed borrower, uint256 assets, uint256 remainingDebtAssets)"
  ),
  positionLiquidated: parseAbiItem(
    "event PositionLiquidated(bytes32 indexed marketId, address indexed borrower, address indexed liquidator, address collateralToken, uint256 debtRepaid, uint256 collateralSeized)"
  ),
  poolSupply: parseAbiItem("event Supply(address indexed caller, address indexed receiver, uint256 assets)"),
  poolWithdraw: parseAbiItem("event Withdraw(address indexed caller, address indexed receiver, uint256 assets)"),
} as const;

export const BASE_SEPOLIA_DEPLOY_BLOCK = 70_577_080n;
const MAX_LOG_BLOCK_SPAN = 45_000n;

async function getLogsChunked<TEvent extends (typeof EVENTS)[keyof typeof EVENTS]>(
  client: MergedPublicClient,
  params: {
    address: Address;
    event: TEvent;
    fromBlock: bigint;
    toBlock: bigint;
  }
) {
  const ranges: Array<{ from: bigint; to: bigint }> = [];
  let cursor = params.fromBlock;
  while (cursor <= params.toBlock) {
    const end =
      cursor + MAX_LOG_BLOCK_SPAN - 1n < params.toBlock
        ? cursor + MAX_LOG_BLOCK_SPAN - 1n
        : params.toBlock;
    ranges.push({ from: cursor, to: end });
    cursor = end + 1n;
  }

  const batches = await Promise.all(
    ranges.map((r) =>
      client.getLogs({
        address: params.address,
        event: params.event,
        fromBlock: r.from,
        toBlock: r.to,
      })
    )
  );
  return batches.flat();
}

/**
 * Indexes real onchain protocol events from Base Sepolia logs using chunked block ranges.
 * Defaults to scanning from the Base Sepolia deployment block so confirmed history stays visible.
 * Never fabricates activity entries.
 */
export async function fetchProtocolActivity(
  client: MergedPublicClient,
  options?: {
    fromBlock?: bigint;
    toBlock?: bigint;
    lookbackBlocks?: bigint;
    user?: Address;
    marketId?: Hex;
  }
): Promise<ProtocolActivityEvent[]> {
  const latestBlock = options?.toBlock ?? (await client.getBlockNumber());
  const defaultFrom =
    options?.lookbackBlocks !== undefined
      ? latestBlock > options.lookbackBlocks
        ? latestBlock - options.lookbackBlocks
        : 0n
      : BASE_SEPOLIA_DEPLOY_BLOCK;
  const fromBlock = options?.fromBlock ?? defaultFrom;

  const posMgr = BASE_SEPOLIA_CONFIG.contracts.positionManager;

  const [depLogs, wdLogs, borrowLogs, repayLogs, liqLogs] = await Promise.all([
    getLogsChunked(client, { address: posMgr, event: EVENTS.positionDeposit, fromBlock, toBlock: latestBlock }),
    getLogsChunked(client, { address: posMgr, event: EVENTS.positionWithdraw, fromBlock, toBlock: latestBlock }),
    getLogsChunked(client, { address: posMgr, event: EVENTS.positionBorrow, fromBlock, toBlock: latestBlock }),
    getLogsChunked(client, { address: posMgr, event: EVENTS.positionRepay, fromBlock, toBlock: latestBlock }),
    getLogsChunked(client, { address: posMgr, event: EVENTS.positionLiquidated, fromBlock, toBlock: latestBlock }),
  ]);

  const poolLogGroups = await Promise.all(
    BASE_SEPOLIA_MARKETS.map(async (m) => {
      const [sup, wdr] = await Promise.all([
        getLogsChunked(client, { address: m.poolAddress, event: EVENTS.poolSupply, fromBlock, toBlock: latestBlock }),
        getLogsChunked(client, { address: m.poolAddress, event: EVENTS.poolWithdraw, fromBlock, toBlock: latestBlock }),
      ]);
      return { marketId: m.id, sup, wdr };
    })
  );

  const events: ProtocolActivityEvent[] = [];

  for (const log of depLogs) {
    if (!log.args.marketId || !log.args.user || !log.args.token || log.args.rawAmount === undefined) continue;
    events.push({
      type: "COLLATERAL_DEPOSITED",
      marketId: log.args.marketId,
      actor: log.args.user,
      tokenAddress: log.args.token,
      amount: log.args.rawAmount,
      blockNumber: log.blockNumber,
      transactionHash: log.transactionHash,
      explorerUrl: getTxExplorerUrl(log.transactionHash),
      logIndex: log.logIndex,
    });
  }

  for (const log of wdLogs) {
    if (!log.args.marketId || !log.args.user || !log.args.token || log.args.rawAmount === undefined) continue;
    events.push({
      type: "COLLATERAL_WITHDRAWN",
      marketId: log.args.marketId,
      actor: log.args.user,
      tokenAddress: log.args.token,
      amount: log.args.rawAmount,
      blockNumber: log.blockNumber,
      transactionHash: log.transactionHash,
      explorerUrl: getTxExplorerUrl(log.transactionHash),
      logIndex: log.logIndex,
    });
  }

  for (const log of borrowLogs) {
    if (!log.args.marketId || !log.args.user || log.args.assets === undefined) continue;
    events.push({
      type: "BORROW",
      marketId: log.args.marketId,
      actor: log.args.user,
      tokenAddress: BASE_SEPOLIA_CONFIG.contracts.usdc,
      amount: log.args.assets,
      blockNumber: log.blockNumber,
      transactionHash: log.transactionHash,
      explorerUrl: getTxExplorerUrl(log.transactionHash),
      logIndex: log.logIndex,
    });
  }

  for (const log of repayLogs) {
    if (!log.args.marketId || !log.args.borrower || log.args.assets === undefined) continue;
    events.push({
      type: "REPAY",
      marketId: log.args.marketId,
      actor: log.args.borrower,
      tokenAddress: BASE_SEPOLIA_CONFIG.contracts.usdc,
      amount: log.args.assets,
      blockNumber: log.blockNumber,
      transactionHash: log.transactionHash,
      explorerUrl: getTxExplorerUrl(log.transactionHash),
      logIndex: log.logIndex,
    });
  }

  for (const log of liqLogs) {
    if (!log.args.marketId || !log.args.borrower || log.args.debtRepaid === undefined) continue;
    events.push({
      type: "LIQUIDATION",
      marketId: log.args.marketId,
      actor: log.args.borrower,
      tokenAddress: log.args.collateralToken,
      amount: log.args.debtRepaid,
      blockNumber: log.blockNumber,
      transactionHash: log.transactionHash,
      explorerUrl: getTxExplorerUrl(log.transactionHash),
      logIndex: log.logIndex,
    });
  }

  for (const group of poolLogGroups) {
    for (const log of group.sup) {
      if (!log.args.caller || log.args.assets === undefined) continue;
      events.push({
        type: "SUPPLY",
        marketId: group.marketId,
        actor: log.args.caller,
        tokenAddress: BASE_SEPOLIA_CONFIG.contracts.usdc,
        amount: log.args.assets,
        blockNumber: log.blockNumber,
        transactionHash: log.transactionHash,
        explorerUrl: getTxExplorerUrl(log.transactionHash),
        logIndex: log.logIndex,
      });
    }
    for (const log of group.wdr) {
      if (!log.args.receiver || log.args.assets === undefined) continue;
      events.push({
        type: "WITHDRAW",
        marketId: group.marketId,
        actor: log.args.receiver,
        tokenAddress: BASE_SEPOLIA_CONFIG.contracts.usdc,
        amount: log.args.assets,
        blockNumber: log.blockNumber,
        transactionHash: log.transactionHash,
        explorerUrl: getTxExplorerUrl(log.transactionHash),
        logIndex: log.logIndex,
      });
    }
  }

  return events
    .filter((e) => {
      if (options?.marketId && e.marketId.toLowerCase() !== options.marketId.toLowerCase()) return false;
      if (options?.user && e.actor.toLowerCase() !== options.user.toLowerCase()) return false;
      return true;
    })
    .sort((a, b) => {
      if (a.blockNumber !== b.blockNumber) return a.blockNumber > b.blockNumber ? -1 : 1;
      return b.logIndex - a.logIndex;
    });
}
