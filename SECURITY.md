# Security Policy

## Prototype Posture

Merged is currently an **unaudited testnet prototype** deployed on **Base Sepolia** (`chainId: 84532`).

- Do **not** deploy these smart contracts to Base Mainnet or use them with real funds without independent smart contract audits, formal economic review, and full legal/regulatory clearance.
- Mock tokens (`mAAPL`, `mNVDA`, `mUSDC`) and mock feeds on Base Sepolia are test assets with no real financial value.

## Supported Versions

| Version / Branch | Network | Security Updates |
| --- | --- | --- |
| `main` (v0.8.x) | Base Sepolia (`84532`) | Actively maintained |
| Older tags | Base Sepolia (`84532`) | Unsupported |

## Reporting a Vulnerability

Please **do not** report security vulnerabilities in public GitHub issues or pull requests.

Instead, report vulnerabilities privately via **GitHub Security Advisories**:

1. Navigate to `https://github.com/OpeyemiMoses/merged/security/advisories/new`
2. Include a clear description of the vulnerability, affected file(s) or contract(s), steps to reproduce (a Foundry PoC test is ideal), and estimated impact.

We aim to acknowledge reports within 48 hours and provide an assessment or fix timeline as soon as possible.

## Security Scope

High-priority areas include:

- Collateral custody, withdrawal health-factor bypasses, or liquidation accounting errors (`contracts/src/`)
- Oracle freshness, sequencer uptime, or B20 multiplier double-counting flaws (`OracleAdapter.sol`, `src/lib/b20/`)
- Share-price manipulation, phantom yield, or free-liquidity bypasses (`LendingPool.sol`, `SupplyVault.sol`)
- Contract-address allowlist bypasses (`MarketRegistry.sol`, `src/config/assets.ts`)
- Frontend transaction construction mismatches (`src/lib/contracts/transactionService.ts`)

## Out of Scope

- Testnet faucet rate limits or depletion of valueless Base Sepolia mock tokens
- Third-party RPC downtime on public Base Sepolia endpoints
- Issues requiring a compromised user wallet or private key
