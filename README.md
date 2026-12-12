<p align="center">
  <img src="brand/og-card.png" alt="Merged: Borrow USDC against tokenized stocks on Base" width="100%" />
</p>

# Merged

**Your stocks. Your liquidity.**

Merged is a non-custodial, open-ended lending protocol on Base that lets holders borrow USDC against allowlisted B20 tokenized stocks without selling their long-term equity exposure. It combines isolated single-stock markets and unified multi-stock portfolio credit under one deterministic onchain risk engine, backed by realized variable borrower interest and strict oracle fail-safes.

| Field | Details |
| --- | --- |
| **Category** | Non-Custodial Tokenized Equity Lending Protocol (DeFi / RWA) |
| **Status** | Live Testnet Prototype (Base Sepolia, `chainId: 84532`) |
| **Hackathon Track** | Base Stocks Maxxing Season: Programmable Stock Markets |
| **Live App URL** | [merged-web-production-84af5b79.up.railway.app](https://merged-web-production-84af5b79.up.railway.app) |
| **Repository** | [github.com/OpeyemiMoses/merged](https://github.com/OpeyemiMoses/merged) |
| **License** | [MIT](LICENSE) |

---

## Judges Guide (How to Test)

### Project Summary

- **What it does:** Enables holders of allowlisted B20 tokenized stocks (`mAAPL`, `mNVDA`, `mMSFT`, `mAMZN`, `mTSLA`, `mGOOGL` on testnet) to deposit shares as non-custodial collateral and borrow USDC with no fixed maturity date or late fees.
- **Problem solved:** Tokenized stock holders on Base must sell shares (losing long-term upside and triggering taxable events) just to access working USDC liquidity.
- **Core innovation:** Dual lending modes (Isolated single-stock pools + Unified multi-stock portfolio credit with a 60% concentration cap) sharing a B20-multiplier-aware, Chainlink-guarded onchain risk engine where supplier yield comes strictly from realized borrower interest (90% suppliers / 10% timelocked protocol reserve).
- **Why it matters:** Turns passive tokenized equities on Base into productive, composable collateral while enforcing institutional-grade accounting invariants onchain.

### Live Demo & Access

- **Live Web Application (Railway):** [https://merged-web-production-84af5b79.up.railway.app](https://merged-web-production-84af5b79.up.railway.app)
- **Live 24/7 Autonomous Repay Keeper:** Running continuously on Railway (`merged-repay-keeper` worker), polling Base Sepolia every 20 seconds for armed `MergedRepayAgent` policies.
- **Live Smart Contracts:** Deployed and seeded with `200,000+ mUSDC` liquidity across 7 active pools (6 Isolated + 1 Unified Portfolio) + `MergedRepayAgent` on **Base Sepolia** (`chainId: 84532`).
- **Demo Video:** To be linked here once recorded for submission.
- **Run Locally (Optional):**

```bash
git clone https://github.com/OpeyemiMoses/merged.git
cd merged
pnpm install
pnpm run dev
# Open http://localhost:3000
```

> **RPC Tip:** No private keys or `.env` edits are needed to run the frontend. The app defaults to `https://base-sepolia-rpc.publicnode.com`. If your browser wallet uses a slow or unreachable Base Sepolia RPC, point its Base Sepolia RPC URL to `https://base-sepolia-rpc.publicnode.com`.

### How to Evaluate (Step-by-Step Walkthrough)

1. **Explore the Landing Page (`/`):** Test the live interactive Borrow Simulator sliders across all 6 stocks (`mAAPL`, `mNVDA`, `mMSFT`, `mAMZN`, `mTSLA`, `mGOOGL`) backed by real Base Sepolia oracle prices and BigInt risk-engine math, and inspect all 7 live pools.
2. **Connect Wallet (`/app/overview`):** Click **Connect Wallet** (MetaMask, Coinbase Wallet, OKX Wallet, or any EIP-6963 browser wallet) and switch to **Base Sepolia** (`84532`). You need a small amount of Base Sepolia ETH for gas.
3. **Mint Free Test Assets (Wallet-Signed Faucet):** Open your connected wallet dropdown in the top right and click **Mint Test Bundle** to sign an onchain `claimBundle()` transaction on `MergedTestnetFaucet`. This mints `10,000 mUSDC` plus `50` each of `mAAPL`, `mNVDA`, `mMSFT`, `mAMZN`, `mTSLA`, and `mGOOGL` directly to your wallet (60-second cooldown). Click **Add mUSDC & all 6 stock tokens to wallet** right below to import all 7 test tokens in one click.
4. **Supply USDC (`/app/supply`):** Choose any of the 7 vaults (6 Isolated single-stock pools + 1 Unified Portfolio pool), approve `mUSDC`, deposit, and verify your live claim and share balance.
5. **Borrow Against Stock Collateral (`/app/borrow`):** Select a market, approve and deposit any of the 6 mock B20 stocks, inspect the live **Health Factor** and **Est. Liquidation Price** preview, and borrow `mUSDC`.
6. **Use the Repay Agent (`/app/agent`):** Grant a bounded non-custodial `mUSDC` spending cap (revocable anytime), type plain-English commands like `"Repay $500 on AAPL"`, `"Restore HF to 2.2"`, or `"Repay all"`, or arm a 24/7 **Auto-Repay Guard Policy** so your loan automatically repays if Health Factor drops below your chosen trigger.
7. **Manage & Repay (`/app/portfolio` -> `/app/positions/[positionId]`):** Inspect your combined portfolio metrics, make a partial repayment or click **Full Repay** (dust-safe repayment settling accrued debt to zero), and withdraw your shares.
8. **Inspect Activity, Liquidations & Live Base B20 Directory (`/app/activity` and `/app/markets`):** Verify that `/app/activity` shows only your connected wallet's confirmed Base Sepolia transactions with BaseScan links, inspect borrower health on the permissionless **Liquidations** tab, and browse live Coinbase Base B20 stocks, Chainlink NAV feeds, and corporate actions on the **Base B20 Directory** tab.

### Key Features to Test

- Wallet-signed onchain testnet faucet (`MergedTestnetFaucet.claimBundle()`) + one-click wallet token import
- Isolated single-stock borrowing (`mAAPL`, `mNVDA`, `mMSFT`, `mAMZN`, `mTSLA`, `mGOOGL`) and Unified Portfolio borrowing (60% per-asset concentration cap)
- Live onchain Health Factor, LTV, Borrow Power, and exact Liquidation Price simulation
- Real-time ERC-4626 USDC Supply Vaults with free-liquidity withdrawal bounds
- Dust-safe partial and full repayment (`repayMax` semantics)
- **Autonomous Repay Agent (`/app/agent` + `/api/agent/keeper` + `pnpm run agent:keeper`):** Non-custodial `MergedRepayAgent` smart contract + autonomous keeper runner (30s UI Auto-Pilot, on-demand cycle API, Vercel Cron `vercel.json`, and 24/7 standalone `pnpm run agent:keeper` loop) that discovers armed guard policies onchain and executes `executeAutoRepay` hands-free when Health Factor crosses your trigger
- Permissionless liquidation scanner and atomic execution (`LiquidationEngine`)
- Live Coinbase Tokenized Stocks API directory (`/api/b20-directory`), Chainlink Base Mainnet NAV feed reads, real-time corporate actions feed, Aerodrome B20/USDC liquidity pools, and Morpho Blue Base lending benchmarks (`/api/ecosystem-partners`)
- **Live Onchain Stock Price Relay (`/api/oracle/sync` + Railway 24/7 worker):** Relays real-time equity prices and Chainlink Base Mainnet B20 NAV prices (`GOOGLc`, `TSLAc`) into Base Sepolia feeds so Health Factors and Auto-Repay Guards react to live market moves
- ERC-8021 Base Builder Codes transaction attribution suffix (`src/lib/contracts/builderCode.ts`) and ERC-8056 `balanceOfUI` adapter support

### Onchain Verification (Base Sepolia, `chainId: 84532`)

Core protocol contracts are verified via Sourcify on chain `84532` and live on BaseScan:

| Contract | Address | Explorer |
| --- | --- | --- |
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
| `mAAPL` (Mock B20) | `0x01F7c215b1425C581136fB3E08E2741bf03f36B3` | [BaseScan](https://sepolia.basescan.org/address/0x01F7c215b1425C581136fB3E08E2741bf03f36B3) |
| `mNVDA` (Mock B20) | `0xf7735e44356114F4836Cc2b5De4B29b0419A4165` | [BaseScan](https://sepolia.basescan.org/address/0xf7735e44356114F4836Cc2b5De4B29b0419A4165) |
| `mMSFT` (Mock B20) | `0x0FfDDF4fd82F6817A3d09CdFDB9663a691E7B8c5` | [BaseScan](https://sepolia.basescan.org/address/0x0FfDDF4fd82F6817A3d09CdFDB9663a691E7B8c5) |
| `mAMZN` (Mock B20) | `0x8DA0C6073D273e63Ca90831Ef3CEf2a846207765` | [BaseScan](https://sepolia.basescan.org/address/0x8DA0C6073D273e63Ca90831Ef3CEf2a846207765) |
| `mTSLA` (Mock B20) | `0x22F29014D50156bf35aF4A2E5E26Ac97E185EF43` | [BaseScan](https://sepolia.basescan.org/address/0x22F29014D50156bf35aF4A2E5E26Ac97E185EF43) |
| `mGOOGL` (Mock B20) | `0x1C9878cF357Fdb112A746bf0a4a57c869aCA2404` | [BaseScan](https://sepolia.basescan.org/address/0x1C9878cF357Fdb112A746bf0a4a57c869aCA2404) |

All pool, vault, and oracle feed addresses are stored in [config/base-sepolia.json](config/base-sepolia.json). Judges can independently verify live onchain reads and contract state by running:

```bash
pnpm run test:live
```

### Testing Evidence

- **Foundry Smart Contracts (`forge test`):** `21/21` tests passing, including `MergedRepayAgent` tests, 256 fuzz runs, and 2,048 stateful invariant calls validating all 20 protocol invariants.
- **TypeScript SDK & Live Chain Integration (`vitest`):** `15/15` pure BigInt risk/oracle/allowlist/ERC-8021/B20/Agent-planner unit tests passing and `4/4` live Base Sepolia integration tests passing (`19/19` total).
- **Build & Type Safety:** `tsc --noEmit` (`0` errors) and `next build` (`0` warnings, `0` errors across all routes).

### Important Notes

- **Unaudited Testnet Prototype:** Operating exclusively on Base Sepolia (`84532`). Base Mainnet (`8453`) is intentionally blocked in code (`src/config/chains.ts`) until independent audits and regulatory review are completed.
- **Labeled Mock Assets:** `mAAPL`, `mNVDA`, `mMSFT`, `mAMZN`, `mTSLA`, `mGOOGL`, and `mUSDC` are Base Sepolia test tokens with no real financial value, built behind swappable B20 and Chainlink interfaces.
- **Geographic Eligibility:** Per Base Stocks Maxxing Season rules, this protocol is not intended for US users.

---

## Problem Statement

Long-term equity investors holding tokenized stocks on Base face an all-or-nothing liquidity trap: accessing USDC requires selling shares, forfeiting upside exposure, and potentially triggering taxable events. Generic crypto money markets are poorly suited for tokenized equities because they ignore B20 corporate-action multipliers, rely on ticker symbols instead of verified issuer contracts, lack L2 sequencer/corporate-action fail-safes, or expose every lender to cross-collateral contagion from a single volatile stock.

## The Solution

Merged provides purpose-built, non-custodial lending infrastructure designed specifically for B20 tokenized stocks on Base:

- **Strict Contract-Address Allowlisting:** Collateral assets are verified by contract address and bytecode, never by ticker string.
- **Dual Risk Modes:** Borrowers can isolate risk inside dedicated single-stock markets (`mAAPL`, `mNVDA`, `mMSFT`, `mAMZN`, `mTSLA`, `mGOOGL`) or combine multiple allowlisted stocks inside one Unified Portfolio account governed by per-asset LTVs and a 60% concentration cap.
- **B20 & Oracle Safety:** Reads corporate-action multipliers cleanly without double-counting Chainlink total-return feeds, and fails closed on stale prices, corporate-action halts, or L2 sequencer downtime while keeping repayments open.
- **Real Yield Only:** USDC suppliers receive ERC-4626 vault shares backed strictly by 90% of realized borrower interest, with withdrawals enforced against pool free liquidity.

---

## Key Features

| Feature | How It Works | Why It Matters |
| --- | --- | --- |
| **Isolated Stock Pools** | Each allowlisted stock has its own USDC `LendingPool`, ERC-4626 `SupplyVault`, LTV, liquidation threshold, borrow cap, and pause flags. | Prevents risk in one equity from spilling over into other markets. |
| **Unified Portfolio Credit** | Multi-asset account aggregating allowlisted B20 holdings under per-asset collateral factors, volatility haircuts, and a 60% concentration cap. | Gives diversified stock holders capital-efficient credit in one position. |
| **Open-Ended Loans** | Per-second kinked interest accrual with no maturity date, no late fees, and dust-safe full repayment. | Borrowers hold as long as Health Factor stays above `1.00`. |
| **Live Risk & Liquidation Preview** | Solidity-parity BigInt risk engine (`src/lib/risk/riskEngine.ts`) simulates Health Factor, LTV, Borrow Power, and exact Liquidation Price before signing. | Eliminates guesswork before submitting onchain transactions. |
| **Permissionless Liquidations** | Anyone can inspect borrower health and atomically liquidate positions at or below `HF = 1.00` within strict close-factor and bonus bounds. | Protects USDC suppliers from bad debt during market drawdowns. |
| **Wallet-Signed Testnet Faucet** | `MergedTestnetFaucet.claimBundle()` lets testers mint `10,000 mUSDC` and `50` each of all 6 mock stocks directly from their connected wallet with zero server keys. | Instant, self-serve evaluation on Base Sepolia. |

---

## How It Works

1. **Supply USDC:** Suppliers deposit `USDC` into an isolated or unified `SupplyVault` and receive ERC-4626 vault shares whose exchange rate rises strictly from realized borrower interest.
2. **Deposit Verified Stock Collateral:** Borrowers approve and deposit allowlisted B20 stock tokens into `CollateralVault` via `PositionManager`.
3. **Borrow USDC:** `PositionManager` accrues interest, queries `OracleAdapter` for fresh prices and sequencer health, checks borrow caps and post-borrow Health Factor (`> 1.00`), and transfers USDC from `LendingPool`.
4. **Repay & Withdraw:** Borrowers repay partially or in full at any time. Collateral withdrawals run a full post-withdrawal health check (including portfolio concentration caps) before releasing shares.
5. **Liquidate if Unhealthy:** If price drops or accrued interest push `HF <= 1.00`, any liquidator can call `LiquidationEngine` to repay debt and claim discounted collateral atomically.

```mermaid
flowchart LR
  Supplier["USDC Supplier"] -->|"Deposit / Withdraw"| Vault["SupplyVault (ERC-4626)"]
  Vault <--> Pool["LendingPool (USDC + Rate Index)"]
  Borrower["B20 Stock Holder"] -->|"Deposit / Borrow / Repay"| PM["PositionManager"]
  PM -->|"Custody"| CV["CollateralVault"]
  PM <--> Pool
  PM -->|"Price + Freshness + Sequencer"| Oracle["OracleAdapter"]
  PM -->|"Allowlist + Caps + Pauses"| Reg["MarketRegistry"]
  Liquidator["Permissionless Liquidator"] -->|"Liquidate HF <= 1.0"| Liq["LiquidationEngine"]
  Liq --> PM
  Pool -->|"10% Interest Split"| Res["ProtocolReserve (Timelocked)"]
```

---

## System Architecture

Merged separates deterministic onchain accounting (`contracts/src/`), a pure BigInt TypeScript SDK (`src/lib/`), and a Next.js 15 App Router frontend (`src/app/`):

- **Smart Contracts (`contracts/src/`):** 9 modular Solidity `0.8.24` contracts built with OpenZeppelin `v5.1.0` (`ReentrancyGuard`, `SafeERC20`, `ERC4626`, `AccessControl`). See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for contract boundaries and fixed-point math (`WAD = 1e18`, `RAY = 1e27`).
- **SDK & Indexing (`src/lib/`):** Typed Foundry ABI exports (`abis.ts`), 7-step B20 verification (`b20/stockDiscovery.ts`), B20 multiplier adapter (`b20/b20Adapter.ts`), Chainlink oracle service (`oracle/oracleService.ts`), Solidity-parity risk engine (`risk/riskEngine.ts`), transaction builders (`contracts/transactionService.ts`), and chunked onchain event indexing from deployment block `70,577,080` (`indexer/marketIndexer.ts`).
- **Web Application (`src/app/`):** Client-rendered wallet flows powered by `wagmi` + `viem` + TanStack Query, Framer Motion kinetic typography, shimmer skeleton reveals, and per-route OpenGraph/Twitter link previews. See [docs/UI_ARCHITECTURE.md](docs/UI_ARCHITECTURE.md) and [docs/BRAND.md](docs/BRAND.md).

---

## Technology Stack

| Layer | Technologies | Role |
| --- | --- | --- |
| **Smart Contracts** | Solidity `0.8.24`, Foundry (`forge`/`cast`), OpenZeppelin `v5.1.0` | Core lending pools, ERC-4626 vaults, risk math, fuzz & invariant tests |
| **Frontend** | Next.js `15.2.4` (App Router), React `19`, TypeScript `5.7`, Tailwind CSS `4` | Landing page, multi-route DeFi workspace, responsive UI, SEO metadata |
| **Web3 & Data** | `wagmi 2.14`, `viem 2.23`, `@tanstack/react-query 5.69`, `zod 3.24` | Wallet connections (EIP-6963), live RPC reads, transaction signing |
| **Motion & Charts** | `framer-motion 15`, `recharts 2.15`, `lucide-react` | Kinetic text/metric animations, interactive rate curves, icons |
| **Testing** | Foundry (`forge test`), `vitest 3.0.5` | Smart contract unit/fuzz/invariant suites + TS unit & live integration tests |

---

## Integrations and Ecosystem

| Integration | Status | Usage |
| --- | --- | --- |
| **Base (`Base Sepolia 84532`)** | Deployed | Primary L2 execution environment for all contracts and lending markets |
| **Coinbase Tokenized Stocks API** | Live Integrated (`/api/b20-directory`) | Real-time directory of 100 Base B20 stocks, Chainlink NAV feed mappings, prospectuses, and corporate actions |
| **Base Builder Codes (ERC-8021)** | Integrated (`bc_gc42f3o2`) | Appends registered ERC-8021 Schema 0 `dataSuffix` (`0x62635f6763343266336f320b0080218021802180218021802180218021`) to all user write transactions |
| **Base B20 / ERC-8056 Standard** | Adapter Implemented (Mock B20 on Testnet) | Supports `balanceOfUI` (ERC-8056) and `scaledBalanceOf` with 7-step allowlist verification (`src/lib/b20/`) |
| **Chainlink (`AggregatorV3Interface`)** | Integrated (Mock Feeds on Testnet) | Price feeds, freshness checks, and L2 sequencer uptime validation (`OracleAdapter.sol`) |
| **OpenZeppelin `v5.1.0`** | Integrated | Audited base primitives for ERC-4626, AccessControl, ReentrancyGuard, SafeERC20 |
| **Sourcify** | Verified | Independent smart contract source verification on Base Sepolia (`84532`) |
| **Official Base Mainnet B20 & Feeds** | Planned (Post-Audit) | Drop-in address config swap once audited and approved for mainnet |

Full ecosystem notes are documented in [docs/ECOSYSTEM.md](docs/ECOSYSTEM.md).

---

## Application Routes

| Route | Purpose |
| --- | --- |
| `/` | Landing page with live interactive Borrow Simulator, protocol stats, and market showcase |
| `/app/overview` | Protocol liquidity summary, interactive metric tooltips, featured markets, and wallet summary |
| `/app/markets` | Full market comparison table (Isolated / Unified Portfolio) + permissionless **Liquidations** tab |
| `/app/markets/[marketId]` | Individual market telemetry, interactive kinked interest rate curve, and oracle/risk parameters |
| `/app/borrow` | Guided deposit + borrow flow with real-time allowance checks, Health Factor, and Liquidation Price |
| `/app/supply` | ERC-4626 USDC deposit and free-liquidity-bounded withdrawal flow across all 3 vaults |
| `/app/agent` | Non-custodial Repay Agent console (repay anytime by command) + 24/7 Auto-Repay Guard policies & runner |
| `/app/portfolio` | Combined supplier claims, locked collateral, active debt, and available borrow capacity |
| `/app/positions/[positionId]` | Position health monitor, partial/full dust-safe repayment, add collateral, safe max withdrawal |
| `/app/activity` | Connected wallet's personal Base Sepolia transaction history with direct BaseScan links |

---

## Getting Started

### Prerequisites

- Node.js `20+` and `pnpm 9+`
- [Foundry](https://book.getfoundry.sh/getting-started/installation) (`forge`, `cast`) for contract builds/tests

### Installation & Local Run

```bash
git clone https://github.com/OpeyemiMoses/merged.git
cd merged
pnpm install
pnpm run dev
```

Open `http://localhost:3000`. No private keys are required to run the web app against the live Base Sepolia contracts.

### Optional Environment Variables

Copy `.env.example` to `.env` only if you want custom RPC endpoints, a custom `NEXT_PUBLIC_SITE_URL` for link previews, or contract deployment credentials (never commit `.env`):

```bash
cp .env.example .env
```

### Production Build

```bash
pnpm run typecheck
pnpm run test
pnpm run build
pnpm run start -p 3000
```

### Smart Contract Commands

```bash
cd contracts
forge build
forge test -vv
```

---

## Deployment & Infrastructure

- **Onchain Layer:** Live on Base Sepolia (`84532`), configured via [config/base-sepolia.json](config/base-sepolia.json) and verified on Sourcify.
- **Frontend & API (`merged-web` on Railway):** Hosted live at [https://merged-web-production-84af5b79.up.railway.app](https://merged-web-production-84af5b79.up.railway.app) on Next.js 15.5.29 with OpenGraph/Twitter link previews and live Coinbase Tokenized Stocks API proxy (`/api/b20-directory`).
- **Autonomous Worker (`merged-repay-keeper` on Railway):** Dedicated 24/7 background service running `pnpm run agent:keeper`, scanning Base Sepolia every 20 seconds and executing eligible `MergedRepayAgent.executeAutoRepay()` calls hands-free with Base Builder Code `bc_gc42f3o2`.

---

## Security and Trust

- **Role Separation:** `MarketRegistry` and `ProtocolReserve` separate configuration, pause, and timelocked governance roles with no arbitrary owner drain.
- **Fail-Closed Oracles:** Stale prices, invalid/zero rounds, corporate-action halts, or L2 sequencer downtime block new borrows and risky withdrawals while keeping debt repayments open.
- **20 Tested Accounting Invariants:** Covering cash conservation, interest split (`90%` supplier / `10%` reserve), vault solvency, health-factor bounds, and liquidation safety.

See [SECURITY.md](SECURITY.md) and [docs/SECURITY_AND_RULES.md](docs/SECURITY_AND_RULES.md) for full details and responsible disclosure instructions.

---

## Testing and Verification

```bash
# TypeScript typecheck
pnpm run typecheck

# Pure BigInt risk engine, allowlist, and oracle unit tests (9/9)
pnpm run test

# Live Base Sepolia onchain integration tests (4/4)
pnpm run test:live

# Foundry unit, fuzz (256 runs), and stateful invariant tests (17/17)
cd contracts && forge test -vv
```

---

## Roadmap

### Completed

- Core Solidity protocol (`10` modules incl. `MergedRepayAgent`) + 20-invariant Foundry test suite (`21/21` passing)
- Live Base Sepolia deployment, liquidity seeding, E2E smoke test, and Sourcify verification
- Wallet-signed `MergedTestnetFaucet` (`10,000 mUSDC`, `50 mAAPL`, `50 mNVDA`)
- Live Coinbase Tokenized Stocks API directory (`/api/b20-directory`), Base Builder Codes (`bc_gc42f3o2`), and ERC-8056 `balanceOfUI` adapter support (`19/19` Vitest tests passing)
- Full Next.js 15 web app (10 routes), custom Stock Ninja brand suite, kinetic typography, shimmer skeleton reveals, and per-route OpenGraph/Twitter previews
- Live Railway production deployment (`merged-web` + 24/7 `merged-repay-keeper` worker)

### In Progress

- Demo video walkthrough & final hackathon submission form

### Planned

- Independent smart contract security audits and formal verification
- Additional allowlisted B20 equities (`MSFT`, `AMZN`, `TSLA`) when official feeds launch
- Base Mainnet readiness review and legal/geographic compliance gating

---

## Limitations and Known Issues

- **Testnet Only:** Currently runs strictly on Base Sepolia (`84532`) with mock B20 tokens (`mAAPL`, `mNVDA`) and mock price feeds.
- **RPC Rate Limits:** Public Base Sepolia RPCs can occasionally throttle rapid log queries; the indexer mitigates this with chunked `45,000`-block scans and automatic retry/fallback handling.
- **No Mainnet Audits Yet:** Contracts are unaudited and must not be deployed to mainnet as-is.

---

## Developer & SDK Usage

External developers can import the pure BigInt risk engine, typed ABIs, and transaction builders directly:

- `pnpm run export:abis`: Regenerates `src/lib/contracts/abis.ts` from Foundry build artifacts.
- `src/lib/risk/riskEngine.ts`: Deterministic `previewPositionRisk()` and `previewMaxSafeCollateralWithdraw()` functions matching Solidity rounding semantics.
- `src/lib/contracts/transactionService.ts`: Typed `viem` calldata builders for supply, withdraw, deposit collateral, borrow, repay, liquidate, and faucet claims.

---

## Contributing

Contributions are welcome. Please review [CONTRIBUTING.md](CONTRIBUTING.md) and our [Code of Conduct](CODE_OF_CONDUCT.md) before opening a pull request, and use the templates in `.github/ISSUE_TEMPLATE/` for bugs or feature proposals.

---

## License

Released under the [MIT License](LICENSE).

---

## Contact & Links

- **Live App:** [https://merged-web-production-84af5b79.up.railway.app](https://merged-web-production-84af5b79.up.railway.app)
- **GitHub:** [github.com/OpeyemiMoses/merged](https://github.com/OpeyemiMoses/merged)
- **Onchain Registry (BaseScan):** [0x1c04...1aBb](https://sepolia.basescan.org/address/0x1c04AB593c40A8c4d9713402b8CF2b9045931aBb)
- **Architecture Docs:** [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | [docs/ECOSYSTEM.md](docs/ECOSYSTEM.md) | [docs/SECURITY_AND_RULES.md](docs/SECURITY_AND_RULES.md) | [docs/BRAND.md](docs/BRAND.md) | [docs/UI_ARCHITECTURE.md](docs/UI_ARCHITECTURE.md)
