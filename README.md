<p align="center">
  <img src="brand/og-card.png" alt="Merged: Borrow USDC against tokenized stocks on Base" width="100%" />
</p>

# Merged

**Borrow USDC against tokenized stocks on Base without selling your shares, and let an autonomous onchain agent guard your loan while you sleep.**

Your stocks are climbing. You need cash today. Selling forfeits your upside and triggers a taxable event.
Merged lets you lock allowlisted B20 tokenized stocks as non-custodial collateral, borrow open-ended USDC with zero origination fee and no repayment deadline, and keep 100% of your long-term equity exposure ([`PositionManager.borrow`](contracts/src/positions/PositionManager.sol#L140)).
If prices slide overnight, you do not have to wake up liquidated: you can arm a bounded, non-custodial **Auto-Repay Guard** once, and the 24/7 Railway keeper calls [`MergedRepayAgent.executeAutoRepay`](contracts/src/agent/MergedRepayAgent.sol#L330) to pay down only enough USDC to lift your Health Factor back to your chosen target ([`scripts/repay-keeper.ts`](scripts/repay-keeper.ts)).

App: **https://merged.devhub.forum** (works with MetaMask, Coinbase Wallet, OKX Wallet, or any EIP-6963 browser wallet on Base Sepolia)
Demo: **https://youtu.be/oIg8uEcPF10**

Built on Base Sepolia (`chainId: 84532`) for **Base Stocks Maxxing Season (Programmable Stock Markets)**:

- **6 tokenized stock markets + 1 Unified Portfolio pool** seeded with `$200,000+ mUSDC` live liquidity (`mAAPL`, `mNVDA`, `mMSFT`, `mAMZN`, `mTSLA`, `mGOOGL`)
- **Non-custodial Autonomous Repay Agent** (`MergedRepayAgent`) controlled strictly by the borrower's onchain spending cap, trigger Health Factor, target Health Factor, and one-transaction revoke
- **24/7 Railway autonomous keeper & live stock price relay** (`merged-repay-keeper`) polling armed guard policies every 20 seconds and syncing real-time stock prices and Chainlink Base Mainnet NAV feeds (`TSLAc`, `GOOGLc`) onchain
- **ERC-4626 Supply Vaults** where supplier yield comes strictly from realized borrower interest (90% suppliers / 10% timelocked protocol reserve)
- **Live Base ecosystem telemetry** reading the Coinbase Tokenized Stocks API (`/api/b20-directory`), Chainlink Base Mainnet B20 NAV feeds, Aerodrome B20/USDC liquidity pools, and Morpho Blue Base lending benchmarks (`/api/ecosystem-partners`)
- **ERC-8021 Base Builder Codes** (`bc_gc42f3o2`) appended to every user write transaction and every autonomous keeper execution ([`src/lib/contracts/builderCode.ts`](src/lib/contracts/builderCode.ts))

**What Merged makes live and verifiable on Base Sepolia:**

1. **Dual lending modes under one risk engine.** Isolate single-stock risk inside dedicated markets (`mAAPL`, `mNVDA`, `mMSFT`, `mAMZN`, `mTSLA`, `mGOOGL`), or bundle multiple stocks into one Unified Portfolio credit line guarded by a 60% per-asset concentration cap ([`PositionManager._evaluateCollateral`](contracts/src/positions/PositionManager.sol#L279)).
2. **Autonomous overnight loan defense.** Arm a policy once via [`MergedRepayAgent.setPolicy`](contracts/src/agent/MergedRepayAgent.sol#L100) with a bounded `mUSDC` allowance and a cooldown; the Railway keeper discovers armed policies from onchain events and executes `executeAutoRepay` hands-free when Health Factor drops below your trigger.
3. **Self-serve wallet-signed testnet faucet.** Anyone can mint `10,000 mUSDC` and `50` each of all 6 mock B20 stocks directly from their connected wallet via [`MergedTestnetFaucet.claimBundle`](contracts/src/mocks/MergedTestnetFaucet.sol#L51) with zero server keys.
4. **Real-time stock prices driving onchain Health Factors.** The live price relay ([`src/lib/oracle/livePriceRelay.ts`](src/lib/oracle/livePriceRelay.ts)) syncs live equity prices and Chainlink Base Mainnet NAV feeds onto Base Sepolia feeds so Health Factors, liquidation prices, and Auto-Repay Guards move with real markets.
5. **Verified contracts and full invariant coverage.** Core contracts are Sourcify `exact_match` verified on chain `84532`, backed by `21/21` Foundry tests (256 fuzz runs + 2,048 stateful invariant calls across 20 protocol invariants) and `19/19` Vitest unit and live-chain integration tests.

## Two ways to borrow

| Mode | Collateral | Terms & Guardrails |
|---|---|---|
| **Isolated stock pools** (`mAAPL`, `mNVDA`, `mMSFT`, `mAMZN`, `mTSLA`, `mGOOGL`) | One allowlisted stock per pool | Dedicated `LendingPool` and `SupplyVault`, per-stock LTV (`45%` to `55%`), liquidation threshold (`65%` to `70%`), `0%` origination fee, open-ended duration. Volatility in one stock never spills into another pool |
| **Unified portfolio credit** | Any combination of allowlisted B20 stocks in one position | Shared Health Factor and credit line across all deposited stocks, weighted by per-asset collateral factors with a hard `60%` single-stock concentration cap enforced on borrow and collateral withdrawal |

Borrowers choose one-click presets (`Conservative 25%`, `Balanced 40%`, `Max`) on `/app/borrow`, preview exact Health Factor and Liquidation Price from the Solidity-parity BigInt risk engine ([`src/lib/risk/riskEngine.ts`](src/lib/risk/riskEngine.ts)), and repay partially or in full at any time with dust-safe `repayMax` semantics ([`PositionManager.repayMax`](contracts/src/positions/PositionManager.sol#L190)).

## The limits are live and enforced

Every safety rule is enforced onchain inside the contracts on Base Sepolia, before any funds move.

**Lending & oracle rules: held by the protocol contracts.**

| Rule | Enforced onchain | Code |
|---|---|---|
| Contract-address allowlist | Collateral is checked by verified contract address, never ticker string. Unlisted or paused collateral reverts | [`MarketRegistry.sol`](contracts/src/registry/MarketRegistry.sol) |
| Fail-closed oracle & L2 sequencer guard | Stale prices, zero/invalid rounds, corporate-action halts, or Base sequencer downtime block new borrows and risky withdrawals while keeping repayments open | [`OracleAdapter.getPrice`](contracts/src/oracle/OracleAdapter.sol#L124) |
| B20 multiplier accounting | Reads `balanceOfUI` (ERC-8056) and B20 multipliers cleanly without double-counting Chainlink total-return feeds | [`OracleAdapter.getCollateralValueUsd`](contracts/src/oracle/OracleAdapter.sol#L173) |
| Post-action Health Factor & 60% cap | Every borrow and collateral withdrawal runs a full post-action solvency check (`HF > 1.00`) and portfolio concentration cap before releasing funds | [`PositionManager.withdrawCollateral`](contracts/src/positions/PositionManager.sol#L195) |
| Permissionless liquidations | Any caller can liquidate an unhealthy position (`HF <= 1.00`) within strict close-factor and bonus bounds to protect suppliers | [`LiquidationEngine.liquidate`](contracts/src/liquidation/LiquidationEngine.sol#L65) |
| Realized interest & free-liquidity bounds | Suppliers earn strictly `90%` of realized borrower interest (`10%` to timelocked `ProtocolReserve`) and withdrawals are capped by available pool cash | [`SupplyVault.sol`](contracts/src/vault/SupplyVault.sol), [`LendingPool.sol`](contracts/src/market/LendingPool.sol) |

**Autonomous Repay Agent: held by `MergedRepayAgent` itself.**

| Guardrail | What the contract enforces | Code |
|---|---|---|
| Non-custodial custody | The agent never holds user funds in advance; it only pulls `mUSDC` directly from the borrower's wallet into `PositionManager.repayOnBehalf` | [`MergedRepayAgent._pullAndRepay`](contracts/src/agent/MergedRepayAgent.sol#L373) |
| Hard spending cap | Every auto-repay is bounded by `min(maxRepayPerAction, remainingAllowance, walletBalance, neededForTargetHF)` | [`MergedRepayAgent.previewAutoRepay`](contracts/src/agent/MergedRepayAgent.sol#L196) |
| Trigger & cooldown | `executeAutoRepay` reverts unless the policy is active, current `HF < triggerHealthFactorWad`, and the borrower's cooldown has elapsed | [`MergedRepayAgent.executeAutoRepay`](contracts/src/agent/MergedRepayAgent.sol#L330) |
| Instant revoke | The borrower can disable any policy in one transaction (`disablePolicy`) or set `mUSDC` allowance to zero at any time | [`MergedRepayAgent.disablePolicy`](contracts/src/agent/MergedRepayAgent.sol#L139) |

## Autonomous Repay Agent

The agent lives at `/app/agent` and works in two modes:

1. **Repay anytime by plain-English command:** Type `"Repay $500 on AAPL"`, `"Restore HF to 2.2"`, or `"Repay all"`. The deterministic planner ([`src/lib/agent/repayPlanner.ts`](src/lib/agent/repayPlanner.ts)) resolves exact onchain amounts and builds a single non-custodial transaction.
2. **24/7 Auto-Repay Guard:** Grant a bounded `mUSDC` spending cap, set your Trigger Health Factor (for example `1.55`), Target Health Factor (for example `2.00`), max per action, and cooldown. The always-on Railway worker ([`scripts/repay-keeper.ts`](scripts/repay-keeper.ts)) scans Base Sepolia every 20 seconds and executes eligible rescues hands-free.

**Check the live APIs in 10 seconds, no wallet needed:**

```bash
curl -s https://merged.devhub.forum/api/b20-directory | head -c 400; echo
curl -s https://merged.devhub.forum/api/ecosystem-partners | head -c 400; echo
curl -s https://merged.devhub.forum/api/stocks/sparklines | head -c 400; echo
```

## The lender's side

USDC holders who do not own stocks can supply directly into any of the 6 isolated stock vaults or the Unified Portfolio vault at `/app/supply`:

- **ERC-4626 vault shares:** Depositing `mUSDC` mints standard vault shares whose exchange rate increases strictly as borrowers accrue and repay interest.
- **No fake emissions:** Yield comes 100% from real borrower interest (`90%` to suppliers, `10%` to the timelocked `ProtocolReserve`).
- **Withdraw anytime:** Withdrawals settle directly against available pool free liquidity without lockup windows.

## Live ecosystem & price relay

- **Coinbase Tokenized Stocks Directory (`/api/b20-directory`):** Live directory of 100 Base B20 tokenized stocks, issuer metadata, Chainlink NAV feed addresses, and corporate actions surfaced on `/app/markets`.
- **Base Mainnet Ecosystem Benchmarks (`/api/ecosystem-partners`):** Live read-only quotes from 6 Aerodrome Base Mainnet B20/USDC liquidity pools, 6 Morpho Blue Base lending markets, and 6 Chainlink Base Mainnet B20 NAV feeds.
- **Onchain Price Relay (`/api/oracle/sync` + `scripts/repay-keeper.ts`):** Periodically relays real-time equity quotes and Chainlink Base Mainnet NAV prices (`GOOGLc`, `TSLAc`) into Base Sepolia feeds so testnet loans behave like live markets.
- **Intraday Sparklines (`/api/stocks/sparklines`):** Real-time directional sparklines rendered across `/app/overview` and `/app/markets`.

## Try it in 2 minutes (Judges walkthrough)

1. Open **https://merged.devhub.forum** and try the live Borrow Simulator on the landing page across all 6 stocks.
2. Click **Launch App**, connect your wallet on **Base Sepolia (`84532`)**, and open the top-right wallet menu.
3. Click **Mint Test Bundle** to sign an onchain `claimBundle()` transaction on `MergedTestnetFaucet` (mints `10,000 mUSDC` plus `50` each of `mAAPL`, `mNVDA`, `mMSFT`, `mAMZN`, `mTSLA`, `mGOOGL`). Click **Add mUSDC & all 6 stock tokens to wallet** right below to import them in one click.
4. Go to **`/app/borrow`**, pick a single stock (like `mGOOGL`) or **Unified Portfolio**, click **Balanced 40%**, approve and deposit stock collateral, and borrow `mUSDC`.
5. Go to **`/app/agent`**, grant a bounded `mUSDC` cap, try a command like `"Restore HF to 2.2"`, or arm a 24/7 **Auto-Repay Guard Policy**.
6. Go to **`/app/supply`** to deposit into any ERC-4626 USDC vault, **`/app/portfolio`** to manage or click **Full Repay** and withdraw your shares, and **`/app/activity`** to inspect your wallet's confirmed Base Sepolia transactions on BaseScan.

> **RPC Tip:** No private keys or `.env` edits are required to run locally. If a browser wallet hits a slow Base Sepolia RPC, point its Base Sepolia RPC URL to `https://base-sepolia-rpc.publicnode.com`.

## Onchain contracts (Base Sepolia, `84532`)

Core protocol contracts are verified via Sourcify (`exact_match`) on chain `84532`. Full pool, vault, and oracle feed addresses are stored in [`config/base-sepolia.json`](config/base-sepolia.json).

| Contract | Address | Explorer |
|---|---|---|
| `MarketRegistry` | `0x1c04AB593c40A8c4d9713402b8CF2b9045931aBb` | [BaseScan](https://sepolia.basescan.org/address/0x1c04AB593c40A8c4d9713402b8CF2b9045931aBb) |
| `OracleAdapter` | `0xa9D1A59583691349D9612533768Aa7951572b4B5` | [BaseScan](https://sepolia.basescan.org/address/0xa9D1A59583691349D9612533768Aa7951572b4B5) |
| `InterestRateModel` | `0xEEF02E8a5fA108478979E8982e43890517AA6c9C` | [BaseScan](https://sepolia.basescan.org/address/0xEEF02E8a5fA108478979E8982e43890517AA6c9C) |
| `CollateralVault` | `0x6A9e29Fbb08AE762B7135351e4E508a319B11636` | [BaseScan](https://sepolia.basescan.org/address/0x6A9e29Fbb08AE762B7135351e4E508a319B11636) |
| `PositionManager` | `0xd641F9405Ba2eBd6041A015994c184A4484017De` | [BaseScan](https://sepolia.basescan.org/address/0xd641F9405Ba2eBd6041A015994c184A4484017De) |
| `LiquidationEngine` | `0x6065F43061602a0094BB6bB9EA57d26573da3660` | [BaseScan](https://sepolia.basescan.org/address/0x6065F43061602a0094BB6bB9EA57d26573da3660) |
| `ProtocolReserve` | `0x6404785812410187175e01d854426Dc612AfAb0C` | [BaseScan](https://sepolia.basescan.org/address/0x6404785812410187175e01d854426Dc612AfAb0C) |
| `MergedRepayAgent` | `0x91c3787a30F034990283d5E77Bc7820C6172e9C3` | [BaseScan](https://sepolia.basescan.org/address/0x91c3787a30F034990283d5E77Bc7820C6172e9C3) |
| `MergedTestnetFaucet` (6-Stock V2) | `0x4cDd817a2BE4a824Cc07e185f9754CeA8a5f963E` | [BaseScan](https://sepolia.basescan.org/address/0x4cDd817a2BE4a824Cc07e185f9754CeA8a5f963E) |
| `MockUSDC` (`mUSDC`) | `0x694d026698354D7958C350384BB6756C77D2Bc05` | [BaseScan](https://sepolia.basescan.org/address/0x694d026698354D7958C350384BB6756C77D2Bc05) |
| `mAAPL` / `mNVDA` / `mMSFT` / `mAMZN` / `mTSLA` / `mGOOGL` | See [`config/base-sepolia.json`](config/base-sepolia.json) | All 6 mock B20 contracts + feeds + vaults Sourcify verified |

## How it runs

| Part | Where |
|---|---|
| [`contracts/src/positions/PositionManager.sol`](contracts/src/positions/PositionManager.sol) | Core borrowing, repayment, collateral withdrawal, Health Factor, and 60% concentration cap enforcement |
| [`contracts/src/agent/MergedRepayAgent.sol`](contracts/src/agent/MergedRepayAgent.sol) | Non-custodial onchain Repay Agent (`setPolicy`, `disablePolicy`, `executeRepayNow`, `executeAutoRepay`) |
| [`contracts/src/oracle/OracleAdapter.sol`](contracts/src/oracle/OracleAdapter.sol) | Chainlink price freshness, L2 sequencer uptime check, corporate-action halt guard, and B20 multiplier valuation |
| [`contracts/src/market/LendingPool.sol`](contracts/src/market/LendingPool.sol) | Per-second kinked interest accrual, borrow/repay accounting, and 90/10 realized interest split |
| [`contracts/src/vault/SupplyVault.sol`](contracts/src/vault/SupplyVault.sol) | ERC-4626 USDC supplier vaults with free-liquidity withdrawal bounds |
| [`contracts/src/liquidation/LiquidationEngine.sol`](contracts/src/liquidation/LiquidationEngine.sol) | Permissionless liquidation execution when `HF <= 1.00` |
| [`contracts/src/mocks/MergedTestnetFaucet.sol`](contracts/src/mocks/MergedTestnetFaucet.sol) | Wallet-signed 6-stock + `mUSDC` testnet faucet (`claimBundle`) |
| [`scripts/repay-keeper.ts`](scripts/repay-keeper.ts) | 24/7 Railway autonomous worker polling armed guard policies every 20s and relaying live stock prices every 180s |
| [`src/lib/risk/riskEngine.ts`](src/lib/risk/riskEngine.ts) | Pure BigInt Solidity-parity Health Factor, Borrow Power, LTV, and Liquidation Price preview engine |
| [`src/lib/agent/repayPlanner.ts`](src/lib/agent/repayPlanner.ts) | Natural-language command parser and deterministic transaction planner for the Repay Agent |
| [`src/lib/oracle/livePriceRelay.ts`](src/lib/oracle/livePriceRelay.ts) | Real-time equity price and Chainlink Base Mainnet B20 NAV feed relay into Base Sepolia |
| [`src/lib/contracts/builderCode.ts`](src/lib/contracts/builderCode.ts) | ERC-8021 Schema 0 Base Builder Code suffix builder (`bc_gc42f3o2`) |
| [`src/app/api/`](src/app/api/) | Next.js API routes for Coinbase B20 directory, Aerodrome/Morpho/Chainlink ecosystem telemetry, live sparklines, oracle sync, keeper cycle, and dynamic OpenGraph previews |
| [`docs/`](docs/) | Protocol specs: [ARCHITECTURE.md](docs/ARCHITECTURE.md), [ECOSYSTEM.md](docs/ECOSYSTEM.md), [SECURITY_AND_RULES.md](docs/SECURITY_AND_RULES.md), [BRAND.md](docs/BRAND.md) |

## Attribution

Every write transaction the web app and the autonomous Railway keeper send carries the registered ERC-8021 Schema 0 Base Builder Code **`bc_gc42f3o2`** (data suffix `0x62635f6763343266336f320b0080218021802180218021802180218021`, implemented in [`src/lib/contracts/builderCode.ts`](src/lib/contracts/builderCode.ts)).

## Develop

```bash
git clone https://github.com/OpeyemiMoses/merged.git
cd merged
pnpm install
pnpm run typecheck
pnpm run test          # 15/15 pure BigInt risk, B20, oracle, ERC-8021, and agent-planner tests
pnpm run test:live     # 4/4 live Base Sepolia onchain integration checks (read-only, no keys)
pnpm run build
pnpm run dev           # http://localhost:3000, no secrets needed
```

Run the Solidity unit, fuzz (256 runs), and stateful invariant suite (`21/21` passing across 20 protocol invariants):

```bash
cd contracts
forge test -vv
```

**Notes:** Unaudited testnet prototype operating strictly on Base Sepolia (`84532`). Base Mainnet (`8453`) is intentionally blocked in [`src/config/chains.ts`](src/config/chains.ts) until independent audits and regulatory review are completed. Per Base Stocks Maxxing Season rules, this protocol is not intended for US users.

Node 20+ and `pnpm 9+`. See [SECURITY.md](SECURITY.md) and [CONTRIBUTING.md](CONTRIBUTING.md) for disclosure and contribution guidelines.

## License

MIT
