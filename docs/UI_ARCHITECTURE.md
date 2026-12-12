# Merged UI Architecture & Route Inventory

Follows `UNIVERSAL_UI_DESIGN_AND_IMPLEMENTATION_SKILL.md`, `Merged_Base_Stocks_Maxxing_Build_Blueprint.md`, and `docs/BRAND.md`.

## 1. Visual & Accessibility Foundation
* **Brand:** Convergence Lens mark + Architectural Precision (`MERGED`) wordmark + 5 transparent 3D *Merged Orb* mascots (`AAPL`, `NVDA`, `MSFT`, `AMZN`, `TSLA`).
* **Palette:** Base Blue (`#0052FF`), Crisp White (`#FFFFFF`), Institutional Obsidian (`#090C12`) default dark theme + full Crisp Light mode toggle (`.light`).
* **Accessibility:** Semantic HTML landmarks, WCAG 2.2 AA contrast, visible `:focus-visible` rings, status always communicates with icon + label (never color alone), and `@media (prefers-reduced-motion: reduce)` honored globally.
* **Honest Disclosures:** Every route clearly identifies **Base Sepolia Testnet (`84532`)**, labels mock B20 assets as `"Test asset — not a real stock"`, separates live Base Sepolia markets (`mAAPL`, `mNVDA`, `Portfolio`) from upcoming stock archetypes (`MSFT`, `AMZN`, `TSLA`), and never displays fabricated TVL or fake tx states.

## 2. Complete Route Inventory

| Route | Access | Purpose | Primary Action | Key States Handled |
| --- | --- | --- | --- | --- |
| `/` | Public | Editorial landing page introducing Merged, live Base Sepolia protocol pulse, 5 Merged Orbs showcase, Isolated vs. Unified Portfolio mechanics, FAQ, and honest disclaimers | Launch App / Explore Markets | Live RPC loading, RPC error fallback, reduced motion |
| `/app/overview` | Public + Wallet | Live protocol totals, featured markets, live oracle/sequencer health, connected user positions & vault shares | Navigate to Borrow / Supply / Position | Loading skeletons, disconnected prompt, empty positions |
| `/app/markets` | Public + Wallet | Browse & filter Isolated and Unified Portfolio markets with verified contract badges, APR/Est. APY, utilization, caps, and oracle health | Open Market Detail / Borrow / Supply | Filter tabs, mobile card view, stale oracle badges |
| `/app/markets/[marketId]` | Public + Wallet | Deep market telemetry: Recharts kinked interest-rate curve, utilization, liquidity, supply/borrow caps, oracle feed & timestamp | Borrow or Supply in this market | Invalid marketId recovery, live rate curve marker |
| `/app/borrow` | Wallet (Base Sepolia) | Guided step flow: choose Isolated/Portfolio -> select allowlisted B20 asset -> deposit collateral (Approve + Deposit) -> preview LTV/HF -> borrow USDC | Deposit Collateral & Borrow USDC | Wrong network switch, stale oracle block, paused market, cap/LTV validation, pending/confirmed/failed tx |
| `/app/supply` | Wallet (Base Sepolia) | Compare all 3 ERC-4626 USDC vaults, deposit USDC (Approve + Deposit), withdraw available free liquidity | Deposit / Withdraw USDC | Free-liquidity constraint banner, supply cap check, pending/confirmed/failed tx |
| `/app/portfolio` | Wallet (Base Sepolia) | Combined overview of wallet balances, supplied vault shares, and active borrowing positions across all markets | Open Position Details / Manage Supply | Disconnected state, zero-balance empty state |
| `/app/positions/[positionId]` | Wallet (Base Sepolia) | Position health factor gauge, LTV bar, collateral valuation, debt principal + accrued interest, and 5 actions (Add Collateral, Borrow More, Partial Repay, Repay Max, Safe Withdraw) | Repay / Close Position / Safe Withdraw | Unhealthy warning, safe withdraw preview, dust-free `repayMax`, stale oracle fail-safe |
| `/app/activity` | Public + Wallet | Real onchain event log indexed from Base Sepolia (`Supply`, `Withdraw`, `Collateral`, `Borrow`, `Repay`, `Liquidation`) with BaseScan links | Filter by event type / My Activity | Loading, empty log state, RPC retry |
| `/app/transparency` | Public + Role-Gated Admin | Verified contract registry, oracle & sequencer status, reserve timelock/floor, 7-step B20 verification status, and onchain role-gated testnet mint/oracle panel | Verify on BaseScan / Testnet Admin (role-checked) | Non-admin read-only boundary, role check onchain |
