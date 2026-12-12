# Merged Smart Contracts

Foundry workspace for the Merged non-custodial tokenized-stock lending protocol on Base Sepolia (`chainId: 84532`).

## Core Modules (`src/`)

- `positions/PositionManager.sol`: Collateral deposits, open-ended borrows, dust-safe repayments, withdrawals, Health Factor, and 60% unified concentration cap.
- `agent/MergedRepayAgent.sol`: Non-custodial onchain Repay Agent (`setPolicy`, `disablePolicy`, `executeRepayNow`, `executeAutoRepay`).
- `market/LendingPool.sol`: Per-second kinked interest accrual and 90/10 realized interest split.
- `vault/SupplyVault.sol`: ERC-4626 USDC supplier vaults bounded by pool free liquidity.
- `oracle/OracleAdapter.sol`: Chainlink freshness checks, L2 sequencer uptime validation, corporate-action halts, and B20 multiplier accounting.
- `liquidation/LiquidationEngine.sol`: Permissionless liquidations when `HF <= 1.00`.
- `registry/MarketRegistry.sol`: Contract-address allowlists, caps, and pause controls.
- `collateral/CollateralVault.sol` & `reserve/ProtocolReserve.sol`: Segregated collateral custody and timelocked protocol reserves.

## Commands

```bash
forge build
forge test -vv
```

After changing any contract ABI, regenerate TypeScript ABIs from the repo root:

```bash
pnpm run export:abis
```
