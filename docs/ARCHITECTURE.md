# Merged Smart Contract Architecture

## System Topology

```text
                    +------------------------+
                    |     MarketRegistry     |
                    |  Allowlist, Risk Caps  |
                    |  Isolated & Portfolio  |
                    +-----------+------------+
                                |
          +---------------------+---------------------+
          |                                           |
          v                                           v
+-------------------+                       +-------------------+
|   OracleAdapter   |                       | InterestRateModel |
| Chainlink V3 + L2 |                       |  Kinked Util APR  |
| Sequencer + B20   |                       |    (RAY 1e27)     |
+---------+---------+                       +---------+---------+
          |                                           |
          +-------------------+   +-------------------+
                              |   |
                              v   v
                    +------------------------+
                    |    PositionManager     |<----+
                    |  Isolated & Portfolio  |     |
                    |  Health, Borrow, Repay |     |
                    +-----+------------+-----+     |
                          |            |           |
           +--------------+            +-----------+--------------+
           |                                       |              |
           v                                       v              v
+--------------------+                   +--------------------+  +--------------------+
|  CollateralVault   |                   |    LendingPool     |  | LiquidationEngine  |
| B20 Custody (Raw + |                   | USDC Cash, Debt    |  | Atomic Repay +     |
| Scaled Semantics)  |                   | Index & Liquidity  |  | Bounded Seizure    |
+--------------------+                   +----+----------+----+  +--------------------+
                                              |          |
                                              v          v
                                    +--------------+ +-----------------+
                                    | SupplyVault  | | ProtocolReserve |
                                    |  (ERC-4626)  | | Governance Floor|
                                    +--------------+ +-----------------+
```

## Distinct Accounting: Isolated vs. Unified Portfolio

* Every market has an explicit `bytes32 marketId` and `MarketType` (`ISOLATED` or `PORTFOLIO`).
* Each market binds its own `LendingPool` and ERC-4626 `SupplyVault` so liabilities and supplier liquidity are never commingled across isolated and unified markets.
* **Isolated Markets:** One verified collateral token address per `marketId`. Position collateral is stored under `(marketId, user, collateralToken)`.
* **Unified Portfolio Market:** A single portfolio `marketId` permits multiple allowlisted B20 assets. Valuation aggregates per-asset risk-adjusted values while enforcing:
  * Per-asset `collateralFactorBps` (Max LTV) and `liquidationThresholdBps`.
  * Per-asset `concentrationCapBps` (maximum share of total portfolio collateral value eligible for borrow power) and optional `concentrationHaircutBps`.
  * Oracle validity across all held collateral assets (fail-safe: invalid oracle on any held asset blocks new borrows and risk-increasing withdrawals).
  * Full-portfolio post-withdrawal health simulation before releasing any single asset.

## B20 Multiplier & Valuation Formula

B20 tokens expose a `multiplier()` (scaled to `1e18` by convention) and `scaledBalanceOf(address)` / `toScaledBalance(uint256)` / `toRawBalance(uint256)`.

* Collateral custody tracks raw ERC-20 token units transferred into `CollateralVault`, while converting to share-equivalent units via `toScaledBalance(rawAmount)` when reporting share equivalents.
* `OracleAdapter` configures `priceIncludesMultiplier` per asset:
  * If `priceIncludesMultiplier == true` (as documented for Chainlink Coinbase B20 total-return feeds), valuation uses `rawAmount` normalized to 18 decimals multiplied by `feedPrice` — avoiding double-counting the multiplier.
  * If `priceIncludesMultiplier == false` (underlying equity price feed), valuation uses `shareEquivalentAmount = toScaledBalance(rawAmount)` normalized to 18 decimals multiplied by `feedPrice`.

## Interest Accrual & Supplier Yield

* `LendingPool.accrueInterest()` runs at the start of every state-changing operation (`supply`, `withdraw`, `borrow`, `repay`, `liquidate`).
* Cumulative borrow index starts at `RAY (1e27)` and accrues linearly per second:
  $$\Delta I = \text{totalBorrows} \times \frac{\text{borrowRatePerSecond} \times \Delta t}{\text{RAY}}$$
* Interest split:
  * `reserveShare = interestAccrued * reserveFactorBps / 10_000` (default `10%`) credited to `ProtocolReserve` accounting.
  * Supplier share (`90%`) stays in `totalAssets()` of `SupplyVault`, naturally increasing share price as borrowers owe and repay interest.
* `SupplyVault.maxWithdraw(owner)` is strictly bounded by `min(convertToAssets(balanceOf(owner)), pool.availableLiquidity())`.
