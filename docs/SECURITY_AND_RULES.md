# Strict Rules, Security Boundaries & Accounting Invariants

This document codifies the non-negotiable engineering, safety, and compliance rules enforced throughout Merged.

---

## 1. Scope & Safety Rules

1. **Testnet-First Only:** Initial deployment targets **Base Sepolia** (`84532`). No unaudited mainnet lending.
2. **Honest Disclosures:** Never claim Merged is audited, production-ready, guaranteed liquid, insured, or legally approved. Clearly mark every mock asset as `"Test asset — not a real stock"`.
3. **No Fabricated Data:** Never invent contract addresses, Chainlink feed addresses, API endpoints, token listings, TVL, APY, partner endorsements, or deployment transactions.
4. **Strict Product Focus:** Stock-collateralized lending protocol only. No token launchpad, trading terminal, stock exchange, brokerage, autonomous agent, or unrelated social features.
5. **Jurisdictional Eligibility:** Do not enable or market trading/borrowing for US users per Base Stocks Maxxing Season rules.
6. **Issuer/Custody Risk Disclosure:** Market price feeds do **not** price issuer insolvency, custody failure, B20 transfer freezes, or redemption halts. Conservative LTVs, caps, and emergency pauses are mandatory.
7. **Onchain Enforcement:** Every risk check, health factor check, cap, oracle freshness rule, and liquidation constraint is enforced in Solidity contracts — never merely in frontend previews.
8. **Role Separation & No Arbitrary Seizure:** Separate `MARKET_ADMIN_ROLE`, `PAUSER_ROLE`, and `GOVERNANCE_ROLE`. No privileged function may arbitrarily seize user collateral. Pausing borrowing never blocks debt repayment.

---

## 2. Oracle Fail-Safe Policy

When an asset's oracle is stale, negative/zero, misconfigured, paused, in corporate-action halt, or when the L2 sequencer is down / in grace period:

* **Blocked:** New borrows, risk-increasing collateral withdrawals, and liquidations (never liquidate using stale or fabricated prices).
* **Allowed:** Partial or full debt repayments, and adding collateral (subject to token transfer policy).

---

## 3. Fixed-Point Math & Rounding Policy

* **Precision Units:**
  * `WAD = 1e18` for ratios, LTV, liquidation thresholds, health factors, and USD valuations (18 decimals).
  * `RAY = 1e27` for interest rates and cumulative borrow index.
  * `BPS = 10_000` for basis-point configuration parameters.
* **Rounding Directions (Protocol-Solvent):**
  * Borrower debt & interest accrual: **round UP** (never undercharge borrowers).
  * Borrow capacity & collateral valuation: **round DOWN** (never over-credit borrowing power).
  * Supplier vault shares minted on deposit: **round DOWN**; assets returned on redeem: **round DOWN**; shares burned on withdraw: **round UP** (standard ERC-4626 solvency).
  * Liquidation collateral seized: **round DOWN** (never exceed debt + incentive rule).

---

## 4. Mandatory 20 Accounting & Security Invariants

All 20 invariants from Section 11 of the blueprint are implemented and tested in `contracts/test/`:

1. Pool cash never becomes negative.
2. Borrowed amount never exceeds configured borrow cap.
3. Borrowed amount never exceeds available liquidity.
4. A user cannot borrow without sufficient collateral.
5. A user cannot withdraw collateral if the resulting position is unhealthy.
6. A user cannot withdraw collateral while debt is unpaid unless remaining collateral remains safe.
7. Full repayment sets debt to zero within defined rounding tolerance.
8. Full repayment makes remaining collateral withdrawable.
9. Partial repayment reduces debt and does not accidentally release all collateral.
10. Supplier shares represent a claim on pool assets; no free yield is minted.
11. Reserve allocation plus supplier allocation equals interest accrued, subject to rounding.
12. A stale or invalid oracle cannot enable new borrowing.
13. A paused market cannot accept new borrow transactions.
14. A liquidation cannot execute against a healthy position.
15. Liquidation cannot seize more collateral than the debt and incentive rules permit.
16. B20 multiplier changes do not corrupt share-equivalent collateral accounting.
17. A fake token with the same symbol but different address is rejected.
18. A failed token transfer reverts state changes.
19. Reentrancy and callback edge cases are covered.
20. All state-changing operations accrue interest before updating debt/supply accounting.

---

## 5. Pre-Mainnet Checklist (Not Yet Completed)

Before any mainnet deployment could ever be considered:
- [ ] Independent smart-contract security audit(s)
- [ ] Formal verification of interest index & ERC-4626 share accounting
- [ ] Oracle manipulation, corporate-action halt, and sequencer downtime simulations
- [ ] B20 freeze/seize & transfer-policy edge case review
- [ ] Liquidation & bad-debt stress testing + stablecoin depeg policy
- [ ] Multisig + timelock governance deployment
- [ ] Legal/regulatory review & geographic access controls
- [ ] Monitoring, incident response, and bug bounty program
