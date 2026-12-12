# Ecosystem Integrations & References

Merged is built specifically for the **Base Stocks Maxxing Season — Programmable Stock Markets** track. Every dependency and ecosystem reference below follows strict engineering boundaries: **no invented addresses, no implicit endorsements, and no unverified third-party trust in onchain risk decisions.**

---

## 1. Core Protocol Ecosystems

### Base (Primary Chain & B20 Tokenized Equities)
* **Initial Deployment Network:** Base Sepolia (`chainId: 84532`)
* **Target Production Architecture:** Base Mainnet (`chainId: 8453`) — strictly disabled until audited and legally cleared.
* **B20 Tokenized Stocks Standard:** Coinbase-issued B20 tokenized equities extend ERC-20 with corporate-action multiplier semantics (`scaledBalanceOf`, `toScaledBalance`, `toRawBalance`, `multiplier`).
  * Merged identifies every collateral asset strictly by **verified contract address** in `MarketRegistry` (never by ticker/symbol alone).
  * Merged reads and surfaces share-equivalent balances and handles transfer-policy/pause reverts gracefully.
* **Official References:**
  * Campaign: https://www.base.org/stocksmaxxing
  * Official Rules: https://www.base.org/stocksmaxxing/rules
  * Base B20 Overview: https://www.base.org/blog/b20-tokenized-stocks-on-base
  * Base Tokenized Stocks API: https://docs.base.org/sdks/tokenized-stocks/overview
  * Base DeFi Integration Guide: https://docs.base.org/build-on-base/integrate-defi/list-tokenized-stocks

### Chainlink (Oracle Pricing & L2 Sequencer Uptime)
* **Preferred Price Source:** Chainlink Coinbase B20 Tokenized Equity Feeds (`AggregatorV3Interface` / `latestRoundData()`).
* **Multiplier Semantics Rule:** Chainlink's Coinbase B20 tokenized-equity feeds report total-return value already incorporating Coinbase's onchain multiplier registry. `OracleAdapter` explicitly tracks `includesMultiplier` per feed config so collateral valuation **never double-counts the B20 multiplier**.
* **Safety Checks Enforced Onchain:**
  * Feed registered & non-paused
  * `answer > 0` and valid round completeness
  * Freshness (`block.timestamp - updatedAt <= maxAge`)
  * Feed decimals verification
  * Base L2 Sequencer Uptime Feed + configurable post-recovery grace period
  * Corporate-action / oracle pause flag
* **Official Reference:**
  * Chainlink Coinbase B20 Feeds: https://docs.chain.link/data-feeds/tokenized-equity-feeds/coinbase

### OpenZeppelin Contracts
* Audited Solidity primitives used across the contract suite:
  * `AccessControl` (separated `MARKET_ADMIN_ROLE`, `PAUSER_ROLE`, `GOVERNANCE_ROLE`)
  * `ReentrancyGuard`
  * `SafeERC20`
  * `ERC4626` / `ERC20`
  * `Math` (`mulDiv` with explicit floor/ceil rounding directions)

### Foundry
* Contract compilation, deterministic unit testing, property-based fuzz testing, stateful invariant testing (all 20 invariants), and Base Sepolia broadcast deployment scripts.

---

## 2. Optional Campaign Ecosystem Partners

Per the build blueprint:

* **BaseStonk** and **Bankr** are noted as the most relevant campaign ecosystem partners to approach for feedback, ecosystem support, and potential distribution.
* **Strict Independence Rule:**
  * Neither BaseStonk nor Bankr is a required protocol dependency.
  * Core lending, collateral custody, valuation, interest accrual, liquidation, and repayment **must never depend** on either partner.
  * Other campaign partners are optional community/ecosystem channels only.
  * This repository makes **no claim of formal partnership, integration approval, or endorsement** from Base, Coinbase, Chainlink, BaseStonk, or Bankr.
