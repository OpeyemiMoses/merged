# Merged: Base Mainnet Migration & Architecture Blueprint

This document records every architectural, smart contract, oracle, keeper, liquidity, and compliance milestone required to move Merged safely from Base Sepolia (`chainId: 84532`) to Base Mainnet (`chainId: 8453`).

---

## 1. Smart Contract Upgrades Required Before Mainnet

### 1.1 Swap Mock Tokens & Price Feeds for Production Base Mainnet Assets
- **Debt Asset:** Replace `MockUSDC` (`0x694d...Bc05`) with canonical Base Mainnet USDC (`0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913`).
- **Collateral Tokens:** Replace all 6 `MockB20Token` deployments (`mAAPL`, `mNVDA`, `mMSFT`, `mAMZN`, `mTSLA`, `mGOOGL`) with verified Base Mainnet B20 tokenized stock contracts discovered and verified by contract address + bytecode (never ticker string).
- **Oracles (`OracleAdapter.sol`):**
  - Replace all `MockV3Aggregator` feeds with official **Chainlink Base Mainnet B20 NAV feeds** (`AAPLc`, `NVDAc`, `MSFTc`, `AMZNc`, `TSLAc`, `GOOGLc`, and additional liquid equities).
  - Connect the official **Chainlink Base Mainnet L2 Sequencer Uptime Feed** (`0xBCF85224fc0756B9Fa45aA7892530B47e10b6433`) instead of `MockSequencerUptimeFeed`.
  - Set `priceIncludesMultiplier = true` for total-return B20 NAV feeds so `OracleAdapter.getCollateralValueUsd` never double-counts corporate action multipliers.
  - Tighten `maxPriceAge` / heartbeat thresholds for US equity market hours vs. weekend/after-hours NAV cadence so weekend gaps do not falsely freeze healthy repayments or trigger bad liquidations.

### 1.2 Make the Autonomous Repay Agent Self-Sustaining & Zero-Idle-Cash Capable
- **Current Testnet Model:** `merged-repay-keeper` on Railway uses a protocol-funded hot wallet to pay Base Sepolia ETH gas, and `MergedRepayAgent` pulls idle `mUSDC` sitting in the borrower's wallet.
- **Mainnet Gas Changes (Two Options, Can Combine Both):**
  1. **Permissionless Caller Incentive (`MergedRepayAgent` V2):** Add an optional small keeper fee (for example, `0.05%` capped at `$1.50` USDC, or borrower-configured `maxKeeperFeeUsd`) paid directly to `msg.sender` when `executeAutoRepay()` succeeds. Third-party bots (Gelato, Chainlink Automation, and open MEV keepers) will then run rescues competitively for free.
  2. **Reserve-Funded Gas Treasury:** Route a capped percentage of `ProtocolReserve` (the 10% interest share) into an automated keeper gas relayer as a fallback so borrowers are guaranteed rescue even during volatile spikes.
- **Mainnet Funding Modes (Solving the "$0 Idle Wallet USDC" Gap):**
  1. **Yield-Earning Safety Cushion:** Let borrowers park a small backup USDC reserve inside an earning vault so their protection buffer generates APY until a rescue triggers.
  2. **Soft Self-Deleveraging (Partial Collateral Trim):** If wallet USDC is `$0`, let the borrower opt into an atomic partial deleverage mode where the agent swaps a small slice (`5%` to `10%`) of locked stock collateral on Aerodrome to pay down debt and lift Health Factor back to target with **0% liquidation penalty** (avoiding a `50%` liquidation + `5%` bonus).
- **Upgrade `MergedRepayAgent` Policy Indexing:** Add an onchain enumerable list or subgraph/Ponder indexer for active armed guards so keepers never rely on RPC `eth_getLogs` chunk scans (which can rate-limit at scale).

### 1.3 Unify Supplier Liquidity & Evaluate Morpho Blue Composability
- **Solve Liquidity Fragmentation (Single Merged USDC Meta-Vault):** Instead of forcing USDC suppliers to choose between 7 separate vaults (`6 Isolated + 1 Unified`), introduce an ERC-4626 **Meta-Vault / Liquidity Allocator** where suppliers deposit USDC into one unified vault that automatically allocates liquidity across individual stock pools and the Unified Portfolio pool based on live utilization and risk caps.
- **Morpho Blue Composability Option:** Keep Merged's custom Solidity engine for our core moats (**Unified Portfolio Credit** and **Autonomous Repay Agent**), and evaluate routing single-stock isolated loans through **Morpho Blue** markets on Base Mainnet to tap existing institutional USDC liquidity and established MEV liquidator bots without cold-starting every isolated pool from `$0` TVL.

### 1.4 Liquidation Architecture, DEX Depth Gating & Bad-Debt Protection
- **Current Testnet Model:** Permissionless `LiquidationEngine.liquidate()` with `5%` bonus (`7%` on TSLA) and `50%` close factor, executed manually via `/app/markets` (`LiquidationPanel.tsx`) or external bots.
- **Mainnet Changes:**
  1. **DEX-Depth-Gated Listings:** Only list stocks on Base Mainnet that have deep, tight-spread **Aerodrome / RFQ USDC exit liquidity** (even if mainnet launches with just 2 to 3 flagship stocks first), sizing borrow caps directly to real onchain liquidation capacity.
  2. **Flash-Loan / DEX Atomic Liquidator Contract:** Deploy a reference open-source liquidator contract that flash-borrows USDC (from Morpho Blue / Balancer / Uniswap V4 on Base), calls `LiquidationEngine.liquidate()`, swaps seized B20 stock back to USDC on **Aerodrome** (or Coinbase/RFQ liquidity), and keeps the `5%` spread. Publish it so MEV bots integrate Day 1.
  3. **Weekend / After-Hours Market-Gap Protection:** Traditional stocks close overnight and on weekends, while crypto markets run 24/7. Add a circuit-breaker / auction mechanism (or wider weekend liquidation spread + dynamic LTV caps per Aerodrome pool depth) so a sudden Monday-open gap down does not leave bad debt in a `SupplyVault`.
  4. **Bad-Debt Socialization / Backstop:** Handle the edge case where collateral value drops below debt value (underwater position) cleanly in `LendingPool.sol` via a `ProtocolReserve` insurance backstop before touching supplier principal.

### 1.5 Governance, Keys, & Timelocks
- **Remove Single EOA Admin:** Transfer all `DEFAULT_ADMIN_ROLE`, `RISK_ADMIN_ROLE`, and `PAUSER_ROLE` permissions on `MarketRegistry`, `OracleAdapter`, `PositionManager`, and `ProtocolReserve` to a **Base Mainnet Safe Multisig (3-of-5)** behind a **48-hour TimelockController** (keeping only an emergency `PAUSER_ROLE` multisig able to pause new borrows immediately without timelock).
- **Remove Testnet Faucet & Price Relay:** Do **not** deploy `MergedTestnetFaucet.sol` or `/api/oracle/sync` on Base Mainnet. On mainnet, prices come exclusively from Chainlink feeds onchain.

---

## 2. Backend, Indexing & Infrastructure Changes

1. **Dedicated Indexer (Ponder or Goldsky Subgraph):**
   - Replace client-side chunked `eth_getLogs` (`src/lib/indexer/marketIndexer.ts`) with a real indexed GraphQL/Postgres backend (Ponder on Railway or Goldsky). Public RPC `getLogs` scans do not scale past a few thousand blocks or concurrent users.
2. **Production RPC Providers:**
   - Replace `base-sepolia-rpc.publicnode.com` with paid redundant Base Mainnet RPCs (Alchemy + QuickNode / Coinbase Developer Platform fallback) configured via server-side proxy so API keys are never exposed in client bundles.
3. **Remove Onchain Oracle Sync from Railway Keeper:**
   - Strip `syncLivePricesOnchain()` from `scripts/repay-keeper.ts` on mainnet (Chainlink handles price updates natively). Keep the worker focused purely on monitoring `MergedRepayAgent` policies + protocol health alerting (PagerDuty/Telegram/Discord alerts on low liquidity, stale feeds, or high utilization).
4. **Enable Base Mainnet in Chain Config:**
   - Update `src/config/chains.ts` to unlock `chainId: 8453` (`base`), add `config/base-mainnet.json`, and remove all `"Test asset"` / `"mUSDC"` labels.

---

## 3. Security, Audits, & Compliance Milestones

1. **Independent Smart Contract Audits:** Minimum 2 audits (plus public contest on Sherlock / Code4rena / Cantina) covering `PositionManager`, `LendingPool`, `SupplyVault`, `OracleAdapter`, `LiquidationEngine`, and `MergedRepayAgent`.
2. **Formal Verification & Economic Risk Modeling:** Stress-test LTVs (`45%` to `55%`), liquidation bonuses (`5%` to `7%`), and borrow caps against real Aerodrome B20/USDC pool depth and historical 1-day/weekend equity gaps (for example, earnings drops of `-20%` overnight on NVDA or TSLA).
3. **Compliance & Geo-Fencing:** Enforce jurisdiction gating (blocking restricted jurisdictions such as US IPs at the edge/proxy layer, plus wallet screening if required by B20 issuer transfer restrictions).
4. **ERC-8021 Builder Code Attribution:** Retain `bc_gc42f3o2` across all mainnet user transactions and keeper executions.

---

## 4. Mainnet Launch Checklist (Ordered Milestones)

1. **Milestone 1 (Contract V2 & Unified Liquidity):** Implement keeper tip + yield-cushion + Aerodrome soft self-deleveraging in `MergedRepayAgent`, build a single ERC-4626 Merged USDC Meta-Vault allocator (and evaluate Morpho Blue routing for isolated single-stock pairs), add underwater bad-debt backstop in `LendingPool`, and remove testnet mocks/price relay from the deployment bundle.
2. **Milestone 2 (Audit & Formal Invariants):** Complete external audits, fix all findings, expand Foundry invariant suite to cover weekend price jumps, soft self-deleveraging, and flash liquidations.
3. **Milestone 3 (Indexer & Infrastructure):** Replace client-side `eth_getLogs` with a Ponder/Goldsky indexer on Railway, configure paid redundant Base Mainnet RPCs, and deploy an open-source Aerodrome flash-liquidator bot.
4. **Milestone 4 (Multisig & DEX-Gated Guarded Launch):** Deploy behind a 3-of-5 Safe + 48h Timelock, list only the 2 to 3 deepest-liquidity B20 equities on Aerodrome first with conservative borrow caps (`$50k` to `$250k` per pool), verify every contract on BaseScan + Sourcify, and open guarded beta before expanding listings and caps.
