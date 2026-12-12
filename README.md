# Merged

> **Borrow against tokenized stocks on Base without selling them.**

**Product Category:** Non-custodial, open-ended, stock-collateralized lending protocol  
**Primary Chain:** Base (**Base Sepolia testnet-first demonstrator**)  
**Primary Lending Asset:** USDC  
**Collateral:** Allowlisted Coinbase-issued B20 tokenized equities on Base (clearly labeled mock B20-compatible test tokens on Base Sepolia where official testnet tokens/feeds are unavailable)  
**Hackathon Track:** Base Stocks Maxxing Season: **Programmable Stock Markets**

---

## Important Safety & Compliance Notice

* **Hackathon Prototype (Testnet-Only):** Merged is an unaudited hackathon prototype built for **Base Sepolia** (`chainId: 84532`). Do **not** deploy these contracts to Base Mainnet or enable real mainnet borrowing without independent security audits, formal accounting/economic verification, and full legal/regulatory review.
* **No Guarantees:** This repository does not represent an audited, production-ready, guaranteed-liquid, insured, or legally approved financial product.
* **Geographic Eligibility:** Per Base Stocks Maxxing Season rules, this protocol must **not** enable or market trading/borrowing for US users.
* **Honest Testnet Labeling:** Any mock B20 tokens or mock Chainlink-compatible feeds deployed on Base Sepolia are explicitly labeled as **"Test asset (not a real stock)"** and are architected behind swappable interfaces.

---

## Current Repository Status

* **Implemented (Phase B, Smart Contracts & Base Sepolia Deployment):** Full Solidity contract architecture (`contracts/src/`), labeled Base Sepolia mocks, 17/17 Foundry unit/fuzz/20-invariant tests, live Base Sepolia deployment (`config/base-sepolia.json`), and confirmed Base Sepolia E2E smoke transactions (`contracts/script/SmokeTestBaseSepolia.s.sol`).
* **Implemented (Phase C, B20 Discovery, Pricing, Risk & SDK Layer):** Typed Foundry ABI exports (`src/lib/contracts/abis.ts`), strict contract-address allowlist (`src/config/assets.ts`), 7-step B20 stock discovery & verification pipeline (`src/lib/b20/stockDiscovery.ts`), B20 multiplier adapter (`src/lib/b20/b20Adapter.ts`), Chainlink/sequencer oracle status service (`src/lib/oracle/oracleService.ts`), Solidity-parity BigInt risk engine (`src/lib/risk/riskEngine.ts`), live Base Sepolia reader/indexer/transaction builder, plus 13/13 unit + live Base Sepolia integration tests.
* **Implemented (Phase D, Next.js 15 Full-Stack App & Wallet-Signed Faucet):** Complete App Router interface (`/`, `/app/overview`, `/app/markets`, `/app/markets/[marketId]`, `/app/borrow`, `/app/supply`, `/app/portfolio`, `/app/positions/[positionId]`, `/app/activity`), centered blurred wallet modal with EIP-6963 & brand icons, wallet-signed onchain `MergedTestnetFaucet` (`0x2D40e9a67C82a2f7a92a6f22A8fDB559F7b79182`) minting `10,000 mUSDC`, `50 mAAPL`, and `50 mNVDA`, live onchain allowance checks, Liquidation Price previews, permissionless Liquidations tab, one-click Add Tokens to Wallet, and full OpenGraph/Twitter link previews across every route.

---

## Core Architecture Overview

Merged supports **two distinct lending market modes** sharing a unified onchain risk engine while keeping accounting strictly separated:

1. **Isolated Markets:** Single allowlisted B20 collateral token per market with dedicated USDC `LendingPool`, ERC-4626 `SupplyVault`, independent `InterestRateModel`, LTV/liquidation thresholds, caps, oracle config, and pause controls.
2. **Unified Portfolio Borrowing:** Multi-asset allowlisted B20 portfolio account with per-asset collateral factors, per-asset liquidation thresholds, per-asset concentration caps/haircuts, aggregate borrow cap, portfolio-wide health factor, and full-portfolio withdrawal simulation.

### Contract Modules (`contracts/src/`)

| Module | Responsibility |
| --- | --- |
| `registry/MarketRegistry.sol` | Strict contract-address allowlist (never ticker-only), isolated & portfolio market configs, caps, and role-separated pause flags |
| `interest/InterestRateModel.sol` | Fixed-point (RAY / 1e27) kinked utilization rate model (default sim: 2% base, 80% optimal U, 8% slope1, 36% slope2) |
| `oracle/OracleAdapter.sol` | Chainlink `AggregatorV3Interface` adapter validating positive answer, freshness/max age, decimals, L2 sequencer uptime + grace period, corporate-action/oracle pauses, and multiplier semantics (no double-counting) |
| `collateral/CollateralVault.sol` | Non-reentrant custody of B20 collateral for isolated & portfolio positions, B20 scaled/raw balance awareness, safe transfer handling |
| `market/LendingPool.sol` | USDC cash/borrow/reserve accounting, cumulative per-second borrow index, reserve factor split (90% suppliers / 10% reserve), free-liquidity enforcement |
| `vault/SupplyVault.sol` | ERC-4626-compatible supplier vault backed strictly by realized borrower interest (no minted/fake yield; withdrawals bounded by free liquidity) |
| `positions/PositionManager.sol` | Isolated & unified portfolio position management, health-factor checks before borrow/withdraw, partial & dust-safe full repayment |
| `liquidation/LiquidationEngine.sol` | Permissionless atomic liquidation for unhealthy positions (`HF <= 1.0`), enforcing close factor, incentive bounds, and oracle validity |
| `reserve/ProtocolReserve.sol` | Transparent reserve tracking with governance timelock/floor constraints (no arbitrary owner drain) |
| `mocks/` | Clearly labeled Base Sepolia test assets (`MockB20Token`, `MockUSDC`, `MockV3Aggregator`, `MockSequencerUptimeFeed`) and wallet-signed `MergedTestnetFaucet` (`claimBundle()`) |

---

## Documentation

* [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): Contract boundaries, math precision, B20 multiplier handling, and oracle fail-safe design.
* [docs/ECOSYSTEM.md](docs/ECOSYSTEM.md): Ecosystem integrations (Base, Base B20, Chainlink, OpenZeppelin, Foundry) and optional ecosystem channels (BaseStonk, Bankr).
* [docs/SECURITY_AND_RULES.md](docs/SECURITY_AND_RULES.md): Strict protocol rules, the 20 tested accounting invariants, and pre-mainnet requirements.

---

## Quick Start (TypeScript SDK & Live Base Sepolia Verification)

```bash
pnpm install
pnpm run export:abis
pnpm run typecheck
pnpm run test        # Pure BigInt risk, allowlist, and oracle unit tests
pnpm run test:live   # Live integration tests against deployed Base Sepolia contracts
```

## Quick Start (Contracts)

```bash
cd contracts
forge install foundry-rs/forge-std --no-git
forge install OpenZeppelin/openzeppelin-contracts@v5.1.0 --no-git
forge build
forge test -vv
```

### Base Sepolia Deployment

Copy `.env.example` to `.env`, configure `BASE_SEPOLIA_RPC_URL` and `DEPLOYER_PRIVATE_KEY`, and run:

```bash
cd contracts
forge script script/DeployBaseSepolia.s.sol:DeployBaseSepolia \
  --rpc-url "$BASE_SEPOLIA_RPC_URL" \
  --broadcast
```
