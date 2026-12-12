import type { Metadata } from "next";
import {
  DocsCallout,
  DocsSection,
  DocsShell,
  type TocItem,
} from "@/components/docs/DocsShell";
import { buildRouteMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildRouteMetadata({
  title: "Disclaimer | Merged",
  description:
    "Important disclosures, testnet status, lending and liquidation risks, and regional eligibility terms for Merged.",
  path: "/disclaimer",
});

const DISCLAIMER_TOC: readonly TocItem[] = [
  { id: "testnet-notice", label: "Testnet prototype notice" },
  { id: "not-financial-advice", label: "No financial or legal advice" },
  { id: "eligibility", label: "Regional eligibility" },
  { id: "borrowing-risks", label: "Borrowing & liquidation risks" },
  { id: "supply-risks", label: "Supply & liquidity risks" },
  { id: "automation-risks", label: "Repay Agent & automation" },
  { id: "software-risk", label: "Software & network risk" },
];

export default function DisclaimerPage() {
  return (
    <DocsShell
      sectionLabel="Disclaimer"
      title="Disclaimer & Risk Disclosures"
      description="Please review these important disclosures carefully before using Merged. Understanding how collateralized lending works helps you manage risk responsibly."
      toc={DISCLAIMER_TOC}
    >
      <DocsSection id="testnet-notice" title="Testnet prototype notice" first>
        <p>
          Merged is currently an unaudited prototype operating exclusively on the{" "}
          <strong className="text-[var(--text-primary)]">Base Sepolia test network</strong>. All
          tokens used inside the application (including test USDC and test stock tokens) are
          experimental test assets with no real monetary value and do not represent ownership of
          actual shares or securities.
        </p>

        <DocsCallout title="Never send real funds to testnet addresses">
          Do not transfer real mainnet assets or real USDC to any Merged testnet address. Assets
          sent across the wrong network may be permanently unrecoverable.
        </DocsCallout>
      </DocsSection>

      <DocsSection id="not-financial-advice" title="No financial or legal advice">
        <p>
          Nothing published on the Merged website, documentation, simulator, or dashboard
          constitutes financial, investment, tax, or legal advice, nor is it an offer or
          solicitation to buy, sell, or hold any security, tokenized equity, or digital asset.
        </p>
        <p>
          All borrowing simulations, projected interest rates, and liquidation estimates are
          provided solely for informational purposes and may change as live market conditions move.
        </p>
      </DocsSection>

      <DocsSection id="eligibility" title="Regional eligibility">
        <p>
          Merged is <strong className="text-[var(--text-primary)]">not intended for US persons</strong>{" "}
          or residents of jurisdictions where tokenized equity products or decentralized lending
          protocols are restricted or prohibited by applicable law.
        </p>
        <p>
          You are solely responsible for confirming that accessing and using this software complies
          with all laws and regulations in your jurisdiction.
        </p>
      </DocsSection>

      <DocsSection id="borrowing-risks" title="Borrowing & liquidation risks">
        <p>
          Borrowing against stock collateral carries material market risk:
        </p>
        <ul className="space-y-3 list-disc pl-5">
          <li>
            <strong className="text-[var(--text-primary)]">Price volatility:</strong> Stock prices
            can move sharply during market hours or around earnings and news events. A price drop
            reduces your Health Factor immediately.
          </li>
          <li>
            <strong className="text-[var(--text-primary)]">Liquidation loss:</strong> If your Health
            Factor reaches 1.00 or below, part of your collateral may be liquidated at a 5% to 7%
            discount to repay your debt.
          </li>
          <li>
            <strong className="text-[var(--text-primary)]">Variable interest rates:</strong> Borrow
            interest accrues continuously and increases when pool utilization rises, which slowly
            increases your owed balance over time.
          </li>
        </ul>
      </DocsSection>

      <DocsSection id="supply-risks" title="Supply & liquidity risks">
        <p>
          Supplying USDC to a lending pool earns variable yield derived strictly from borrower
          interest. Yield is not guaranteed and may be 0% when pool utilization is zero.
        </p>
        <p>
          Withdrawals depend on available unborrowed USDC inside the pool. During periods of high
          utilization, suppliers may need to wait for borrowers to repay or new deposits to arrive
          before withdrawing their full balance.
        </p>
      </DocsSection>

      <DocsSection id="automation-risks" title="Repay Agent & automation">
        <p>
          The Merged Repay Agent helps automate repayments according to rules you set, but automated
          execution cannot guarantee protection in every scenario. Automatic repayments require
          sufficient USDC in your wallet, an active spending cap, normal network availability, and
          valid live price feeds.
        </p>
        <p>
          You remain responsible for monitoring your positions and maintaining healthy collateral
          margins.
        </p>
      </DocsSection>

      <DocsSection id="software-risk" title="Software & network risk">
        <p>
          Merged is provided on an &ldquo;as is&rdquo; and &ldquo;as available&rdquo; basis without
          warranties of any kind. Blockchain networks, price feeds, wallets, and experimental
          software carry inherent technical risks, including bugs, congestion, or temporary outages.
          By interacting with Merged, you acknowledge and accept full responsibility for your
          actions.
        </p>
      </DocsSection>
    </DocsShell>
  );
}
