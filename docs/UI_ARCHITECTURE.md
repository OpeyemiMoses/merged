# Merged UI Architecture & Route Inventory

Follows `UNIVERSAL_UI_DESIGN_AND_IMPLEMENTATION_SKILL.md`, `Merged_Base_Stocks_Maxxing_Build_Blueprint.md`, and `docs/BRAND.md`.

## 1. Visual, Motion & Accessibility Foundation
* **Brand:** Convergence Lens mark + `MERGED` wordmark + 3 full-body hero Stock Ninjas + 5 transparent Bubble-Head Ninja Orbs (`AAPL`, `NVDA`, `MSFT`, `AMZN`, `TSLA`).
* **Palette:** Ice-Mist (`#F4F7FF`), Pure White (`#FFFFFF`), Base Cobalt Blue (`#0047FF`) default light editorial theme + toggleable Obsidian Dark mode (`#090C14`).
* **Navigation & Chrome:** Fixed transparent navbar (`fixed top-0 bg-transparent`) with centered navigation links, GPU top-fade scroll mask (`merged-top-fade-scroll`) so upward-scrolling content dissolves cleanly to `0` opacity under the nav, left-to-right Base Blue underline hover on nav links and borderless secondary buttons, and an animated blue dotted particles canvas.
* **Accessibility & SEO:** Semantic HTML landmarks, WCAG 2.2 AA contrast, visible `:focus-visible` rings, `@media (prefers-reduced-motion: reduce)` support, and tailored OpenGraph + Twitter `summary_large_image` metadata (`1200x630` `og-card.png`) on every route.

## 2. Complete Route Inventory

| Route | Access | Purpose | Primary Action | Key States Handled |
| --- | --- | --- | --- | --- |
| `/` | Public | Editorial landing page with 3 posing Stock Ninjas, live Base Sepolia stats, interactive borrow simulator, isolated vs. unified modes, live pools, markets showcase, orbital security visual, and 5 Ninja Orbs | Launch App / Section Anchors | Live RPC loading, reduced motion, theme toggle |
| `/app/overview` | Public + Wallet | Live protocol totals, featured markets, connected user active borrowing positions & supplied vault shares | Borrow / Supply / Manage | Loading skeletons, disconnected prompt, empty positions |
| `/app/markets` | Public + Wallet | Filter Isolated markets, Unified Portfolio, and permissionless Liquidations with APR/Est. APY, utilization, LTV, and price feed health | Borrow / Supply / Liquidate | Filter tabs, mobile card view, position health inspector |
| `/app/markets/[marketId]` | Public + Wallet | Deep market telemetry: Recharts kinked interest-rate curve, utilization, liquidity, supply/borrow caps, and live price feeds | Borrow or Supply | Invalid market recovery, live rate curve marker |
| `/app/borrow` | Wallet (Base Sepolia) | Guided flow: select market -> approve & deposit collateral -> preview Health Factor & exact Liquidation Price -> borrow USDC | Deposit Collateral & Borrow | Real onchain allowance checks, Max buttons, wallet-signed faucet prompt, decoded revert errors |
| `/app/supply` | Wallet (Base Sepolia) | Compare all 3 USDC vaults, approve & deposit USDC, withdraw available free liquidity | Deposit / Withdraw USDC | Real onchain allowance checks, Max buttons, free-liquidity constraint notice |
| `/app/portfolio` | Wallet (Base Sepolia) | Combined overview of wallet balances, supplied vault shares, and active borrowing positions | Open Position / Manage Supply | Disconnected state, zero-balance empty state |
| `/app/positions/[positionId]` | Wallet (Base Sepolia) | Live Health Factor, Liquidation Price / Buffer, LTV bar, collateral valuation, debt + Borrow APR, and 5 actions (Partial Repay, Full Repay, Safe Withdraw, Add Collateral, Borrow More) | Repay / Close / Withdraw | Real onchain allowances, dust-safe Full Repay buffer, Max buttons |
| `/app/activity` | Wallet (Base Sepolia) | Strictly scoped to the connected wallet's confirmed Base Sepolia events (`Supply`, `Withdraw`, `Collateral`, `Borrow`, `Repay`, `Liquidation`) with BaseScan links | Filter by Action / Refresh | Disconnected empty state, chunked indexing from deploy block |
