import type { Metadata } from "next";
import Link from "next/link";
import {
  DocsAtAGlance,
  DocsCallout,
  DocsSection,
  DocsShell,
  type TocItem,
} from "@/components/docs/DocsShell";
import { buildRouteMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildRouteMetadata({
  title: "Docs | Merged",
  description:
    "Plain-English documentation for Merged: borrowing USDC against tokenized stocks, supplying liquidity, using the Repay Agent, rates, and safety.",
  path: "/docs",
});

const DOCS_TOC: readonly TocItem[] = [
  { id: "overview", label: "What is Merged?" },
  { id: "how-merged-works", label: "How Merged works" },
  { id: "supported-stocks", label: "Supported stocks" },
  { id: "borrowing", label: "Borrowing USDC" },
  { id: "unified-portfolio", label: "Unified portfolio" },
  { id: "supply-vaults", label: "Supply vaults" },
  { id: "repay-agent", label: "Repay Agent" },
  { id: "rates-and-fees", label: "Interest rates & fees" },
  { id: "health-factor", label: "Health Factor & liquidations" },
  { id: "security", label: "Security & custody" },
];

export default function DocsPage() {
  return (
    <DocsShell
      sectionLabel="Docs"
      title="Documentation"
      description="Everything you need to know about borrowing USDC against tokenized stocks, earning real yield, and protecting your loans automatically, written in plain English."
      toc={DOCS_TOC}
    >
      <DocsSection id="overview" title="What is Merged?" first>
        <p>
          Merged is a non-custodial lending application on Base that lets you unlock USDC cash using
          your tokenized stocks as collateral, without selling your long-term shares.
        </p>
        <p>
          Instead of choosing between holding your stocks and accessing liquid dollars, Merged lets
          you deposit verified stock tokens, borrow USDC with no fixed repayment deadline, and keep
          your exposure to the underlying shares. Need a step-by-step walkthrough? Head to{" "}
          <Link
            href="/how-to-use"
            className="text-[#0047FF] font-medium underline underline-offset-4 hover:opacity-80"
          >
            How to Use Merged
          </Link>
          .
        </p>

        <DocsAtAGlance
          caption="At a glance"
          cards={[
            {
              eyebrow: "Borrowing",
              headline: "6 live stocks",
              boxLabel: "Flexible credit lines",
              boxValue: "45% to 55% Max LTV",
              detail:
                "Deposit Apple, NVIDIA, Microsoft, Amazon, Tesla, or Google into an isolated pool or one combined portfolio.",
            },
            {
              eyebrow: "Supplying",
              headline: "Real yield",
              boxLabel: "Backed strictly by borrowers",
              boxValue: "90% interest to suppliers",
              detail:
                "Deposit USDC into any pool to earn variable interest paid directly by active borrowers.",
            },
            {
              eyebrow: "Protection",
              headline: "Repay Agent",
              boxLabel: "Always-on loan guard",
              boxValue: "24/7 automatic repay",
              detail:
                "Repay by simple command whenever you want, or set a Health Factor guard to protect your shares automatically.",
            },
          ]}
        />
      </DocsSection>

      <DocsSection id="how-merged-works" title="How Merged works">
        <p>
          Merged brings together two sides of a transparent market on Base: stock holders who want
          USDC liquidity without selling, and USDC suppliers who want yield backed by overcollateralized
          stock deposits.
        </p>
        <ol className="space-y-3 list-decimal pl-5">
          <li>
            <strong className="text-[var(--text-primary)]">Deposit verified stock collateral:</strong>{" "}
            Choose either a single-stock pool or the Unified Portfolio pool and deposit your stock
            tokens. Your shares remain yours and can be withdrawn anytime your loan is covered.
          </li>
          <li>
            <strong className="text-[var(--text-primary)]">Borrow USDC with no deadline:</strong>{" "}
            Draw USDC up to your borrowing limit. There are no monthly due dates, no fixed term, and
            no late penalties.
          </li>
          <li>
            <strong className="text-[var(--text-primary)]">Stay protected as prices move:</strong>{" "}
            Live market prices continuously update your Health Factor. You can add collateral, repay
            any amount, or let the Repay Agent top up repayments automatically.
          </li>
          <li>
            <strong className="text-[var(--text-primary)]">Repay and withdraw anytime:</strong> Pay
            back part or all of your loan whenever you choose. Full repayment clears your balance to
            zero so you can withdraw 100% of your shares.
          </li>
        </ol>
      </DocsSection>

      <DocsSection id="supported-stocks" title="Supported stocks">
        <p>
          Every supported stock on Merged is individually verified before it can be used as
          collateral. Each stock has its own borrowing limit (Max LTV) and liquidation threshold
          calibrated to its typical market volatility.
        </p>

        <div className="overflow-x-auto rounded-2xl border border-[var(--border-subtle)]">
          <table className="w-full text-left text-[14px] border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[12px] uppercase tracking-wider text-[var(--text-muted)]">
                <th className="px-4 py-3 font-semibold">Stock</th>
                <th className="px-4 py-3 font-semibold">Max Borrow (LTV)</th>
                <th className="px-4 py-3 font-semibold">Liquidation Threshold</th>
                <th className="px-4 py-3 font-semibold">Liquidation Fee</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] tabular-nums">
              {[
                { name: "Apple (mAAPL)", ltv: "55%", liq: "70%", bonus: "5%" },
                { name: "Microsoft (mMSFT)", ltv: "55%", liq: "70%", bonus: "5%" },
                { name: "Google / Alphabet (mGOOGL)", ltv: "55%", liq: "70%", bonus: "5%" },
                { name: "NVIDIA (mNVDA)", ltv: "50%", liq: "65%", bonus: "5%" },
                { name: "Amazon (mAMZN)", ltv: "50%", liq: "65%", bonus: "5%" },
                { name: "Tesla (mTSLA)", ltv: "45%", liq: "60%", bonus: "7%" },
              ].map((row) => (
                <tr key={row.name}>
                  <td className="px-4 py-3 font-medium text-[var(--text-primary)]">{row.name}</td>
                  <td className="px-4 py-3 font-semibold text-[#0047FF]">{row.ltv}</td>
                  <td className="px-4 py-3">{row.liq}</td>
                  <td className="px-4 py-3">{row.bonus}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DocsSection>

      <DocsSection id="borrowing" title="Borrowing USDC">
        <p>
          Merged offers two borrowing modes so you can choose between strict single-stock isolation
          and diversified multi-stock credit:
        </p>
        <ul className="space-y-3 list-disc pl-5">
          <li>
            <strong className="text-[var(--text-primary)]">Isolated Stock Pools:</strong> Each stock
            has its own dedicated USDC pool. Risk in one stock never spills over into another
            isolated pool.
          </li>
          <li>
            <strong className="text-[var(--text-primary)]">Live Previews Before Confirming:</strong>{" "}
            Before you confirm a borrow, Merged displays your projected Health Factor, remaining
            borrowing capacity, variable interest rate, and estimated liquidation price.
          </li>
          <li>
            <strong className="text-[var(--text-primary)]">Corporate-Action Aware:</strong> Stock
            splits and issuer multiplier updates are accounted for cleanly so your share value is
            never distorted or double-counted.
          </li>
        </ul>
      </DocsSection>

      <DocsSection id="unified-portfolio" title="Unified portfolio">
        <p>
          If you hold more than one stock, the Unified Portfolio pool lets you deposit multiple
          supported stocks into a single account and borrow USDC against your combined holdings.
        </p>
        <p>
          To keep the shared pool well diversified, any single stock can contribute up to{" "}
          <strong className="text-[var(--text-primary)]">60%</strong> of your total portfolio
          borrowing power when depositing across multiple stocks. This protects both borrowers and
          USDC suppliers from single-stock concentration swings.
        </p>
      </DocsSection>

      <DocsSection id="supply-vaults" title="Supply vaults">
        <p>
          Each borrowing market has a dedicated USDC Supply Vault. When you supply USDC, you earn a
          share of the real interest paid by borrowers in that market.
        </p>
        <ul className="space-y-3 list-disc pl-5">
          <li>
            <strong className="text-[var(--text-primary)]">Real yield only:</strong> 90% of all
            borrower interest goes directly to USDC suppliers, while 10% goes to the protocol
            reserve. There are no artificial incentives or hidden lockups.
          </li>
          <li>
            <strong className="text-[var(--text-primary)]">Flexible withdrawals:</strong> You can
            withdraw your USDC and accrued earnings anytime from the pool&apos;s available
            liquidity.
          </li>
        </ul>
      </DocsSection>

      <DocsSection id="repay-agent" title="Repay Agent">
        <p>
          The Merged Repay Agent is a non-custodial assistant built directly into Merged to help you
          repay loans effortlessly and stay safely away from liquidation.
        </p>
        <ul className="space-y-3 list-disc pl-5">
          <li>
            <strong className="text-[var(--text-primary)]">Repay by command:</strong> Type simple
            requests such as &ldquo;Repay 50%&rdquo;, &ldquo;Restore Health Factor to 2.2&rdquo;, or
            &ldquo;Repay all&rdquo; and confirm the prepared action directly in your wallet.
          </li>
          <li>
            <strong className="text-[var(--text-primary)]">24/7 Automatic Guard:</strong> Set a
            Health Factor trigger (for example, 1.40) and a target Health Factor (for example,
            2.00). If stock prices dip while you are away, the automated guard repays just enough
            USDC from your wallet allowance to bring your position back to safety.
          </li>
          <li>
            <strong className="text-[var(--text-primary)]">You keep full control:</strong> Your USDC
            stays in your wallet until a repayment actually happens, strictly bounded by your chosen
            spending cap, per-repayment limit, and cooldown. You can pause or revoke access anytime.
          </li>
        </ul>
      </DocsSection>

      <DocsSection id="rates-and-fees" title="Interest rates & fees">
        <p>
          Merged uses a transparent variable interest rate curve that adjusts smoothly with pool
          demand, alongside zero origination or hidden service fees.
        </p>

        <div className="overflow-x-auto rounded-2xl border border-[var(--border-subtle)]">
          <table className="w-full text-left text-[14px] border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[12px] uppercase tracking-wider text-[var(--text-muted)]">
                <th className="px-4 py-3 font-semibold">Item</th>
                <th className="px-4 py-3 font-semibold">Rate / Fee</th>
                <th className="px-4 py-3 font-semibold">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] tabular-nums">
              <tr>
                <td className="px-4 py-3 font-medium text-[var(--text-primary)]">
                  Borrow Interest (0% to 80% used)
                </td>
                <td className="px-4 py-3 font-semibold text-[#0047FF]">2.00% to 10.00% APR</td>
                <td className="px-4 py-3">Rises smoothly as more of the pool is borrowed.</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium text-[var(--text-primary)]">
                  Borrow Interest (80% to 100% used)
                </td>
                <td className="px-4 py-3 font-semibold text-[var(--text-primary)]">
                  10.00% to 46.00% APR
                </td>
                <td className="px-4 py-3">
                  Encourages repayments and new USDC deposits when liquidity gets tight.
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium text-[var(--text-primary)]">
                  Origination, Repay, &amp; Late Fees
                </td>
                <td className="px-4 py-3 font-semibold text-[var(--status-healthy)]">0%</td>
                <td className="px-4 py-3">No upfront borrow fee, no early payoff penalty, no due dates.</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium text-[var(--text-primary)]">
                  Repay Agent Fee
                </td>
                <td className="px-4 py-3 font-semibold text-[var(--status-healthy)]">0%</td>
                <td className="px-4 py-3">
                  Automatic protection charges zero service fee on repayments.
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium text-[var(--text-primary)]">
                  Protocol Reserve Split
                </td>
                <td className="px-4 py-3 font-medium text-[var(--text-primary)]">10% of interest</td>
                <td className="px-4 py-3">Remaining 90% of borrower interest goes directly to USDC suppliers.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </DocsSection>

      <DocsSection id="health-factor" title="Health Factor & liquidations">
        <p>
          Your <strong className="text-[var(--text-primary)]">Health Factor</strong> is a simple
          safety score for your loan. Anything above <strong>1.00</strong> means your collateral
          safely covers your borrowed USDC. The higher the number, the bigger your cushion against
          market drops.
        </p>
        <p>
          If stock prices fall or accrued interest pushes your Health Factor down to{" "}
          <strong>1.00 or below</strong>, your position becomes eligible for liquidation. During
          liquidation, up to half of your debt can be repaid at a time in exchange for a discounted
          portion of your stock collateral (5% to 7% liquidation fee depending on the stock),
          restoring the pool to safety.
        </p>

        <DocsCallout title="Stay safely above 1.00">
          Keep a comfortable buffer (for example, Health Factor 1.80 or higher) and consider arming
          the Repay Agent so repayments trigger automatically before liquidation is ever reached.
        </DocsCallout>
      </DocsSection>

      <DocsSection id="security" title="Security & custody">
        <p>
          Merged is non-custodial. Nobody can borrow against your stocks, move your wallet balance,
          or change your loan rules without your signature.
        </p>
        <ul className="space-y-3 list-disc pl-5">
          <li>
            <strong className="text-[var(--text-primary)]">Verified collateral only:</strong> Fake or
            unverified tokens that copy a stock ticker are automatically rejected.
          </li>
          <li>
            <strong className="text-[var(--text-primary)]">Price feed protection:</strong> If a live
            price feed becomes outdated or the network pauses, risky new borrows stop automatically
            while loan repayments always remain open.
          </li>
          <li>
            <strong className="text-[var(--text-primary)]">Testnet transparency:</strong> Merged is
            currently live on Base Sepolia testnet with test assets so anyone can try every feature
            safely without risking real money.
          </li>
        </ul>
      </DocsSection>
    </DocsShell>
  );
}
