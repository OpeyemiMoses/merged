import type { Metadata } from "next";
import {
  DocsCallout,
  DocsSection,
  DocsShell,
  type TocItem,
} from "@/components/docs/DocsShell";
import { buildRouteMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildRouteMetadata({
  title: "Privacy Policy | Merged",
  description:
    "How Merged handles wallet information, public blockchain transactions, browser preferences, and third-party services.",
  path: "/privacy",
});

const PRIVACY_TOC: readonly TocItem[] = [
  { id: "summary", label: "Overview" },
  { id: "information-collected", label: "Information we collect" },
  { id: "public-blockchain", label: "Public blockchain activity" },
  { id: "local-storage", label: "Browser storage" },
  { id: "third-party-services", label: "Third-party services" },
  { id: "data-security", label: "Data & wallet security" },
  { id: "updates", label: "Policy updates" },
];

export default function PrivacyPage() {
  return (
    <DocsShell
      sectionLabel="Privacy Policy"
      title="Privacy Policy"
      description="Merged is built to be privacy-respecting and non-custodial. We do not ask for your name, email address, password, or bank details to use the application."
      toc={PRIVACY_TOC}
    >
      <DocsSection id="summary" title="Overview" first>
        <p>
          Effective date: December 12, 2026. This Privacy Policy explains what information is
          processed when you visit the Merged website or connect a self-custody wallet to interact
          with the protocol.
        </p>

        <DocsCallout title="Plain-English commitment">
          Merged never asks for your seed phrase, private keys, email, or government ID. You connect
          with a public wallet address and keep full control over every signature.
        </DocsCallout>
      </DocsSection>

      <DocsSection id="information-collected" title="Information we collect">
        <p>
          Merged collects only the minimal technical information required to display your balances
          and run the interface reliably:
        </p>
        <ul className="space-y-3 list-disc pl-5">
          <li>
            <strong className="text-[var(--text-primary)]">Public wallet address:</strong> When you
            connect a wallet, Merged reads your public address to display your balances, active
            loans, supply positions, and personal transaction history.
          </li>
          <li>
            <strong className="text-[var(--text-primary)]">Standard network requests:</strong> Like
            any website, our hosting infrastructure temporarily processes basic connection metadata
            (such as IP address, browser type, and requested page) to deliver pages and protect
            against abuse.
          </li>
          <li>
            <strong className="text-[var(--text-primary)]">No personal profiles:</strong> We do not
            sell user data, run third-party ad trackers, or maintain user accounts with names or
            passwords.
          </li>
        </ul>
      </DocsSection>

      <DocsSection id="public-blockchain" title="Public blockchain activity">
        <p>
          Every deposit, borrow, repayment, withdrawal, and Repay Agent rule you sign is recorded on
          a public blockchain (currently Base Sepolia testnet). Public blockchain records are
          permanent, publicly viewable on block explorers, and cannot be altered or deleted by
          Merged.
        </p>
        <p>
          Please keep in mind that anyone can inspect transactions associated with a public wallet
          address on the Base network.
        </p>
      </DocsSection>

      <DocsSection id="local-storage" title="Browser storage">
        <p>
          Merged stores a small number of preferences directly in your own browser so your
          experience stays consistent between visits:
        </p>
        <ul className="space-y-2.5 list-disc pl-5">
          <li>Your chosen appearance mode (Light or Dark theme).</li>
          <li>Your jurisdiction eligibility confirmation inside the Connect Wallet modal.</li>
          <li>Your wallet connection state managed by your browser wallet extension.</li>
        </ul>
        <p>
          You can clear these preferences at any time by clearing your browser&apos;s site data.
        </p>
      </DocsSection>

      <DocsSection id="third-party-services" title="Third-party services">
        <p>
          To display live prices, market directories, and ecosystem data, Merged communicates with
          external network and market data providers, including Base network nodes, Chainlink price
          feeds, Coinbase tokenized stock directory feeds, Aerodrome liquidity feeds, and Morpho
          market feeds.
        </p>
        <p>
          When you click external links (such as BaseScan, Aerodrome, Morpho, or GitHub) or interact
          with your wallet provider, those third parties operate under their own privacy policies.
        </p>
      </DocsSection>

      <DocsSection id="data-security" title="Data & wallet security">
        <p>
          Because Merged is non-custodial, we never hold your private keys or recovery phrases.
          Always double-check transaction details inside your wallet popup before confirming, and
          never share your recovery phrase with anyone claiming to represent Merged.
        </p>
      </DocsSection>

      <DocsSection id="updates" title="Policy updates">
        <p>
          We may update this Privacy Policy as Merged evolves from testnet toward future releases.
          Any updates will be posted on this page with an updated effective date.
        </p>
      </DocsSection>
    </DocsShell>
  );
}
