"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Plus } from "lucide-react";
import { ScrollReveal } from "@/components/motion/MotionPrimitives";
import { RiseText, WriteInText } from "@/components/motion/TextAnimations";
import { cn } from "@/lib/utils";

const FAQ_ITEMS = [
  {
    q: "What is Merged and how does it work?",
    a: "Merged lets you deposit verified tokenized stocks on Base as collateral and borrow USDC without selling your shares. Your stocks stay yours, and you can repay your loan and withdraw your collateral whenever you choose.",
  },
  {
    q: "Is there a repayment deadline or monthly bill?",
    a: "No. Loans on Merged are open-ended with zero origination fees, zero late fees, and no fixed maturity date. You can hold your loan as long as your Health Factor stays safely above 1.00, and repay partially or in full at any time.",
  },
  {
    q: "What is the difference between Isolated Pools and Unified Portfolio?",
    a: "Isolated Pools dedicate one lending pool to a single stock (like Apple, NVIDIA, Microsoft, Amazon, Tesla, or Google) so risk never crosses between assets. Unified Portfolio lets you combine multiple supported stocks inside one credit line, with a 60% single-stock cap to keep the pool diversified.",
  },
  {
    q: "How does the Repay Agent protect my loan automatically?",
    a: "You can type plain-English commands to repay any amount or restore a target Health Factor immediately, or arm an Auto-Repay Guard rule. If stock prices drop below your chosen Health Factor trigger, the agent automatically repays just enough USDC from your bounded wallet allowance to return your position to safety, with zero service fees.",
  },
  {
    q: "What happens if the price of my stock drops?",
    a: "Live market prices continuously update your Health Factor. If a price decline pushes your Health Factor down to 1.00 or below, part of your collateral can be liquidated at a 5% to 7% discount to repay debt and protect USDC suppliers. Keeping a healthy cushion or arming the Repay Agent helps prevent liquidation.",
  },
  {
    q: "How do USDC suppliers earn yield?",
    a: "Suppliers deposit USDC into any of the 7 lending pools and receive 90% of all real interest paid by borrowers in that pool (the remaining 10% goes to the protocol reserve). Withdrawals are available anytime from the pool's free liquidity.",
  },
  {
    q: "How can I try Merged right now without risking real money?",
    a: "Merged is live on the Base Sepolia test network. Connect your wallet, open the wallet menu in the top right, and click Mint Test Bundle to receive 10,000 test USDC plus 50 shares each of all 6 supported stocks for free.",
  },
] as const;

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="faq" className="scroll-mt-32 merged-mist-band py-20 sm:py-28 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        <ScrollReveal className="lg:col-span-4 space-y-5 lg:sticky lg:top-28">
          <WriteInText
            as="p"
            text="Frequently Asked Questions"
            granularity="char"
            stepDelay={0.02}
            showCursor
            className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#0047FF]"
          />
          <RiseText
            as="h2"
            delay={0.08}
            stagger={0.06}
            lines={["Clear answers.", "No fine print."]}
            className="font-display text-3xl sm:text-[42px] font-extrabold tracking-[-0.035em] leading-[1.08]"
          />
          <WriteInText
            as="p"
            delay={0.16}
            granularity="word"
            stepDelay={0.02}
            text="Everything you need to know about borrowing against your stocks, earning yield, and staying protected on Merged."
            className="text-sm sm:text-[15px] text-[var(--text-secondary)] leading-relaxed"
          />
          <div className="flex flex-wrap items-center gap-5 pt-1">
            <Link
              href="/docs"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0047FF] py-1 merged-underline-hover"
            >
              Read full docs
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              href="/how-to-use"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--text-secondary)] hover:text-[#0047FF] py-1 merged-underline-hover transition-colors"
            >
              How to Use
            </Link>
          </div>
        </ScrollReveal>

        <div className="lg:col-span-8 space-y-3">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <ScrollReveal key={item.q} delay={idx * 0.04}>
                <div
                  className={cn(
                    "rounded-2xl border bg-[var(--bg-surface)] transition-colors",
                    isOpen
                      ? "border-[#0047FF]/35 shadow-[0_14px_34px_-18px_rgba(0,71,255,0.22)]"
                      : "border-[var(--border-subtle)] hover:border-[var(--border-strong)]"
                  )}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenIndex(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between gap-4 px-5 sm:px-6 py-5 text-left cursor-pointer"
                  >
                    <span className="font-display text-[15px] sm:text-base font-bold text-[var(--text-primary)] leading-snug">
                      {item.q}
                    </span>
                    <span
                      className={cn(
                        "w-7 h-7 rounded-xl flex items-center justify-center shrink-0 transition-all duration-200",
                        isOpen
                          ? "bg-[#0047FF] text-white rotate-45"
                          : "bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
                      )}
                      aria-hidden="true"
                    >
                      <Plus className="w-4 h-4" />
                    </span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen ? (
                      <motion.div
                        key="content"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="px-5 sm:px-6 pb-5 pt-0 text-sm leading-relaxed text-[var(--text-secondary)]">
                          {item.a}
                        </div>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </div>
              </ScrollReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
