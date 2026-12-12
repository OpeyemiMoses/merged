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
  title: "How to Use | Merged",
  description:
    "Step-by-step guide to connecting your wallet, claiming test tokens, borrowing USDC against stocks, supplying liquidity, and using the Repay Agent on Merged.",
  path: "/how-to-use",
});

const GUIDE_TOC: readonly TocItem[] = [
  { id: "getting-started", label: "Getting started" },
  { id: "connect-wallet", label: "1. Connect your wallet" },
  { id: "mint-tokens", label: "2. Claim free test tokens" },
  { id: "borrow-guide", label: "3. Borrow USDC against stocks" },
  { id: "supply-guide", label: "4. Supply USDC to earn yield" },
  { id: "repay-agent-guide", label: "5. Use the Repay Agent" },
  { id: "manage-repay", label: "6. Repay and withdraw shares" },
];

export default function HowToUsePage() {
  return (
    <DocsShell
      sectionLabel="How to Use"
      title="How to Use Merged"
      description="Follow these six simple steps to try borrowing against tokenized stocks, supplying USDC, and arming automatic loan protection in minutes."
      toc={GUIDE_TOC}
    >
      <DocsSection id="getting-started" title="Getting started" first>
        <p>
          Merged runs on the Base Sepolia test network so you can test every feature with free test
          tokens and zero real financial risk. All you need is a browser wallet (such as MetaMask,
          Coinbase Wallet, OKX Wallet, or Rabby) and a tiny amount of free Base Sepolia ETH to cover
          network transaction fees.
        </p>

        <DocsAtAGlance
          caption="Three minutes from start to finish"
          cards={[
            {
              eyebrow: "Step 1 & 2",
              headline: "Connect & Mint",
              boxLabel: "Free test bundle",
              boxValue: "10,000 mUSDC + 6 Stocks",
              detail:
                "Connect your wallet on Base Sepolia and mint free test dollars and 50 shares of each stock in one click.",
            },
            {
              eyebrow: "Step 3 & 4",
              headline: "Borrow or Supply",
              boxLabel: "Instant execution",
              boxValue: "Live Health Preview",
              detail:
                "Deposit stock shares to draw USDC right away, or deposit USDC into any vault to earn borrower interest.",
            },
            {
              eyebrow: "Step 5 & 6",
              headline: "Protect & Repay",
              boxLabel: "Hands-free safety",
              boxValue: "24/7 Repay Agent",
              detail:
                "Set an Auto-Repay Guard rule once and repay partially or in full whenever you choose.",
            },
          ]}
        />
      </DocsSection>

      <DocsSection id="connect-wallet" title="1. Connect your wallet">
        <ol className="space-y-3 list-decimal pl-5">
          <li>
            Open{" "}
            <Link
              href="/app/overview"
              className="text-[#0047FF] font-medium underline underline-offset-4"
            >
              Launch App
            </Link>{" "}
            and click <strong className="text-[var(--text-primary)]">Connect Wallet</strong> in the
            top right corner.
          </li>
          <li>
            Confirm the regional eligibility checkbox, then select your preferred wallet.
          </li>
          <li>
            If your wallet is on another network, click the{" "}
            <strong className="text-[var(--text-primary)]">Switch Network</strong> prompt so you are
            connected to Base Sepolia.
          </li>
        </ol>
      </DocsSection>

      <DocsSection id="mint-tokens" title="2. Claim free test tokens">
        <p>
          You do not need real money to try Merged. Once your wallet is connected:
        </p>
        <ol className="space-y-3 list-decimal pl-5">
          <li>
            Click your connected wallet address in the top right to open the wallet menu.
          </li>
          <li>
            Click{" "}
            <strong className="text-[var(--text-primary)]">
              Mint Test Bundle (10k mUSDC + 6 Stocks)
            </strong>{" "}
            and approve the transaction in your wallet.
          </li>
          <li>
            Within a few seconds, your wallet receives <strong>10,000 test USDC</strong> and{" "}
            <strong>50 shares each</strong> of Apple, NVIDIA, Microsoft, Amazon, Tesla, and Google.
          </li>
          <li>
            Optionally click{" "}
            <strong className="text-[var(--text-primary)]">
              Add mUSDC &amp; all 6 stock tokens to wallet
            </strong>{" "}
            right below to make every token visible inside your wallet extension.
          </li>
        </ol>

        <DocsCallout title="Need free gas for Base Sepolia?">
          Inside the wallet dropdown, click the free Base Sepolia ETH link at the bottom if you need
          a small amount of test ETH to sign transactions.
        </DocsCallout>
      </DocsSection>

      <DocsSection id="borrow-guide" title="3. Borrow USDC against stocks">
        <ol className="space-y-3 list-decimal pl-5">
          <li>
            Go to{" "}
            <Link
              href="/app/borrow"
              className="text-[#0047FF] font-medium underline underline-offset-4"
            >
              Borrow
            </Link>{" "}
            and pick either an Isolated single-stock market (for example, Google or Apple) or the{" "}
            <strong className="text-[var(--text-primary)]">Unified Portfolio</strong> market.
          </li>
          <li>
            Enter how many shares you want to deposit (or click <strong>Max</strong>), approve the
            token transfer, and click <strong className="text-[var(--text-primary)]">Deposit Collateral</strong>.
          </li>
          <li>
            Enter the USDC amount you want to borrow and review the live right-hand preview showing
            your <strong className="text-[var(--text-primary)]">Health Factor</strong> and{" "}
            <strong className="text-[var(--text-primary)]">Estimated Liquidation Price</strong>.
          </li>
          <li>
            Click <strong className="text-[var(--text-primary)]">Borrow USDC</strong> and confirm in
            your wallet. USDC arrives directly in your wallet right away.
          </li>
        </ol>
      </DocsSection>

      <DocsSection id="supply-guide" title="4. Supply USDC to earn yield">
        <ol className="space-y-3 list-decimal pl-5">
          <li>
            Open{" "}
            <Link
              href="/app/supply"
              className="text-[#0047FF] font-medium underline underline-offset-4"
            >
              Supply
            </Link>{" "}
            and choose any of the 7 lending pools.
          </li>
          <li>
            Enter how much USDC you want to deposit, approve spending, and click{" "}
            <strong className="text-[var(--text-primary)]">Supply USDC</strong>.
          </li>
          <li>
            Track your live share balance and accrued earnings directly on the Supply or Portfolio
            page, and withdraw anytime from available pool liquidity.
          </li>
        </ol>
      </DocsSection>

      <DocsSection id="repay-agent-guide" title="5. Use the Repay Agent">
        <p>
          Open{" "}
          <Link
            href="/app/agent"
            className="text-[#0047FF] font-medium underline underline-offset-4"
          >
            Agent
          </Link>{" "}
          to repay loans effortlessly or arm 24/7 automatic protection:
        </p>
        <ol className="space-y-3 list-decimal pl-5">
          <li>
            <strong className="text-[var(--text-primary)]">Set a spending cap:</strong> Choose the
            maximum amount of USDC the Repay Agent is allowed to use from your wallet (you can
            reduce or revoke it to zero at any time).
          </li>
          <li>
            <strong className="text-[var(--text-primary)]">Repay anytime by command:</strong> Type a
            plain-English instruction like &ldquo;Repay $200 on AAPL&rdquo;, &ldquo;Restore HF to
            2.2&rdquo;, or &ldquo;Repay all&rdquo; and confirm the exact action shown.
          </li>
          <li>
            <strong className="text-[var(--text-primary)]">Arm an Auto-Repay Guard:</strong> Pick a
            market, slide your Trigger Health Factor (such as 1.40) and Target Health Factor (such
            as 2.00), set a per-transaction limit, and click{" "}
            <strong className="text-[var(--text-primary)]">Arm Auto-Repay Guard</strong>. Your loan
            is now watched 24/7 automatically.
          </li>
        </ol>
      </DocsSection>

      <DocsSection id="manage-repay" title="6. Repay and withdraw shares">
        <p>
          Visit{" "}
          <Link
            href="/app/portfolio"
            className="text-[#0047FF] font-medium underline underline-offset-4"
          >
            Portfolio
          </Link>{" "}
          to see all your active loans and supply positions in one place. Click any position to:
        </p>
        <ul className="space-y-2.5 list-disc pl-5">
          <li>Make a partial USDC repayment or click <strong>Full Repay</strong> to clear your debt completely to zero.</li>
          <li>Add extra stock collateral to boost your Health Factor.</li>
          <li>Withdraw unlocked shares back to your wallet whenever your remaining loan is safely covered.</li>
        </ul>
      </DocsSection>
    </DocsShell>
  );
}
