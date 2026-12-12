# Merged

> **Borrow against tokenized stocks on Base without selling them.**

**Product Category:** Non-custodial, open-ended, stock-collateralized lending protocol  
**Primary Chain:** Base (**Base Sepolia testnet-first demonstrator**)  
**Primary Lending Asset:** USDC  
**Collateral:** Allowlisted Coinbase-issued B20 tokenized equities on Base (clearly labeled mock B20-compatible test tokens on Base Sepolia where official testnet tokens/feeds are unavailable)  
**Hackathon Track:** Base Stocks Maxxing Season — **Programmable Stock Markets**

---

## Important Safety & Compliance Notice

* **Hackathon Prototype (Testnet-Only):** Merged is an unaudited hackathon prototype built for **Base Sepolia** (`chainId: 84532`). Do **not** deploy these contracts to Base Mainnet or enable real mainnet borrowing without independent security audits, formal accounting/economic verification, and full legal/regulatory review.
* **No Guarantees:** This repository does not represent an audited, production-ready, guaranteed-liquid, insured, or legally approved financial product.
* **Geographic Eligibility:** Per Base Stocks Maxxing Season rules, this protocol must **not** enable or market trading/borrowing for US users.
* **Honest Testnet Labeling:** Any mock B20 tokens or mock Chainlink-compatible feeds deployed on Base Sepolia are explicitly labeled as **"Test asset — not a real stock"** and are architected behind swappable interfaces.

---

## Current Repository Status

* **Implemented:** Smart contract architecture (`contracts/src/`), Base Sepolia mock B20 & oracle adapters, unit/fuzz/invariant test suite covering all 20 accounting & risk invariants (`contracts/test/`), Base Sepolia deployment script (`contracts/script/`), and ecosystem/architecture/rules documentation (`docs/`).
* **Deferred by Request:** Frontend UI is intentionally not built yet (`src/` will be implemented in a subsequent phase).

---

## Core Architecture Overview

Merged supports **two distinct lending market modes** sharing a unified onchain risk engine while keeping accounting strictly separated:

1. **Isolated Markets** — Single allowlisted B20 collateral token per market with dedicated USDC `LendingPool`, ERC-4626 `SupplyVault`, independent `InterestRateModel`, LTV/liquidation thresholds, caps, oracle config, and pause controls.
2. **Unified Portfolio Borrowing** — Multi-asset allowlisted B20 portfolio account with per-asset collateral factors, per-asset liquidation thresholds, per-asset concentration caps/haircuts, aggregate borrow cap, portfolio-wide health factor, and full-portfolio withdrawal simulation.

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
| `mocks/` | Clearly labeled Base Sepolia test assets (`MockB20Token`, `MockUSDC`, `MockV3Aggregator`, `MockSequencerUptimeFeed`) |

---

## Documentation

* [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — Contract boundaries, math precision, B20 multiplier handling, and oracle fail-safe design.
* [docs/ECOSYSTEM.md](docs/ECOSYSTEM.md) — Ecosystem integrations (Base, Base B20, Chainlink, OpenZeppelin, Foundry) and optional ecosystem channels (BaseStonk, Bankr).
* [docs/SECURITY_AND_RULES.md](docs/SECURITY_AND_RULES.md) — Strict protocol rules, the 20 tested accounting invariants, and pre-mainnet requirements.

---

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
