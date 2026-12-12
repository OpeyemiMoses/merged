# Contributing to Merged

Thanks for your interest in contributing to Merged. We welcome bug fixes, contract tests, risk-engine improvements, UI refinements, and documentation updates.

## Development Setup

### Prerequisites

- Node.js 20+ and `pnpm` 9+
- [Foundry](https://book.getfoundry.sh/getting-started/installation) (`forge` and `cast`) for smart contract work
- A Base Sepolia wallet (MetaMask, Coinbase Wallet, or OKX Wallet) for manual testing

### Local Setup

```bash
git clone https://github.com/OpeyemiMoses/merged.git
cd merged
pnpm install
cp .env.example .env
pnpm run dev
```

For smart contracts:

```bash
cd contracts
forge build
forge test -vv
```

## Workflow and Branching

1. Fork the repository or create a feature branch from `main` using a clear prefix:
   - `feat/<short-name>` for new features
   - `fix/<short-name>` for bug fixes
   - `docs/<short-name>` for documentation updates
   - `test/<short-name>` for test coverage
2. Keep pull requests focused on a single concern.
3. Run all verification checks before opening a pull request:
   - `pnpm run typecheck`
   - `pnpm run test`
   - `pnpm run build`
   - `cd contracts && forge test` (required for any Solidity change)
4. If contract ABIs change, regenerate typed exports with `pnpm run export:abis`.

## Engineering and Safety Rules

- **Testnet-Only Posture:** Do not enable Base Mainnet deployment or mainnet borrowing flows in unaudited prototype branches.
- **No Unverified Addresses:** Never invent or hardcode unverified token or Chainlink feed addresses. All collateral must pass strict contract-address allowlisting.
- **No Secrets:** Never commit `.env` files, private keys, or API keys.
- **Accounting Integrity:** Any change to lending pools, vaults, interest accrual, or liquidations must preserve all 20 protocol invariants in `contracts/test/`.
- **Clean Copy:** Avoid em dashes in UI strings and documentation.

## Reporting Bugs and Requesting Features

Use the structured templates in `.github/ISSUE_TEMPLATE/` when opening an issue. For security vulnerabilities, follow [SECURITY.md](SECURITY.md) instead of opening a public issue.
