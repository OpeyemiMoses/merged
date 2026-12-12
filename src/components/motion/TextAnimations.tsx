"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

type TextTag = "h1" | "h2" | "h3" | "p" | "span" | "div" | "blockquote";

const RISE_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

/**
 * Masked editorial rise-up text reveal.
 * Each word (across optional explicit lines) rises smoothly out of an overflow-hidden baseline mask
 * with zero layout shift.
 */
export function RiseText({
  text,
  lines,
  as: Tag = "div",
  mode = "inView",
  delay = 0,
  stagger = 0.045,
  duration = 0.58,
  className,
  lineClassName,
}: {
  text?: string;
  lines?: string[];
  as?: TextTag;
  mode?: "mount" | "inView";
  delay?: number;
  stagger?: number;
  duration?: number;
  className?: string;
  lineClassName?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const inView = useInView(ref, { once: true, amount: "some" });
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = prefersReducedMotion || mode === "mount" || inView;

  const resolvedLines = useMemo(() => {
    if (lines && lines.length > 0) return lines;
    if (!text) return [];
    return text.split("\n");
  }, [text, lines]);

  // Precompute global word indices so multi-line headings cascade seamlessly.
  const structuredLines = useMemo(() => {
    let idx = 0;
    return resolvedLines.map((line) =>
      line
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .map((word) => ({ word, index: idx++ }))
    );
  }, [resolvedLines]);

  const Component = Tag as React.ElementType;

  if (prefersReducedMotion) {
    return (
      <Component className={className}>
        {resolvedLines.map((line, i) => (
          <React.Fragment key={i}>
            {line}
            {i < resolvedLines.length - 1 ? <br /> : null}
          </React.Fragment>
        ))}
      </Component>
    );
  }

  return (
    <Component ref={ref} className={className}>
      {structuredLines.map((words, lineIdx) => (
        <span
          key={lineIdx}
          className={cn(
            resolvedLines.length > 1 ? "block" : "inline",
            lineClassName
          )}
        >
          {words.map(({ word, index }, wordIdx) => (
            <React.Fragment key={`${lineIdx}-${wordIdx}`}>
              <span className="inline-block overflow-hidden align-bottom py-[0.06em] -my-[0.06em]">
                <motion.span
                  className="inline-block will-change-transform"
                  initial={{ y: "112%", opacity: 0 }}
                  animate={
                    shouldAnimate
                      ? { y: "0%", opacity: 1 }
                      : { y: "112%", opacity: 0 }
                  }
                  transition={{
                    duration,
                    delay: delay + index * stagger,
                    ease: RISE_EASE,
                  }}
                >
                  {word}
                </motion.span>
              </span>
              {wordIdx < words.length - 1 ? " " : null}
            </React.Fragment>
          ))}
        </span>
      ))}
    </Component>
  );
}

/**
 * Kinetic write-in text reveal.
 * - Short labels/callouts write in character-by-character with an optional sleek caret.
 * - Longer sentences/paragraphs sweep in word-by-word with a simultaneous micro-rise so text
 *   feels written onto the page at 60fps with zero layout shift and natural line wrapping.
 */
export function WriteInText({
  text,
  as: Tag = "p",
  mode = "inView",
  granularity,
  delay = 0,
  stepDelay,
  showCursor = false,
  cursorClassName = "bg-[#0047FF]",
  className,
}: {
  text: string;
  as?: TextTag;
  mode?: "mount" | "inView";
  granularity?: "char" | "word";
  delay?: number;
  stepDelay?: number;
  showCursor?: boolean;
  cursorClassName?: string;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const inView = useInView(ref, { once: true, amount: "some" });
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = prefersReducedMotion || mode === "mount" || inView;

  const resolvedGranularity: "char" | "word" =
    granularity ?? (text.length <= 42 ? "char" : "word");

  const resolvedStep =
    stepDelay ?? (resolvedGranularity === "char" ? 0.024 : 0.026);

  const tokens = useMemo(() => {
    if (resolvedGranularity === "word") {
      return text.split(/(\s+)/);
    }
    return text.split(/(\s+)/);
  }, [text, resolvedGranularity]);

  // Precompute sequential indices for character or word mode
  const totalSteps = useMemo(() => {
    if (resolvedGranularity === "char") {
      return Array.from(text).length;
    }
    return tokens.filter((t) => t.trim().length > 0).length;
  }, [text, tokens, resolvedGranularity]);

  const Component = Tag as React.ElementType;

  if (prefersReducedMotion) {
    return <Component className={className}>{text}</Component>;
  }

  let runningIndex = 0;

  return (
    <Component ref={ref} className={className} aria-label={text}>
      {resolvedGranularity === "char"
        ? tokens.map((token, tIdx) => {
            if (/^\s+$/.test(token)) {
              const spaceIdx = runningIndex++;
              return (
                <motion.span
                  key={`sp-${tIdx}`}
                  aria-hidden="true"
                  initial={{ opacity: 0 }}
                  animate={shouldAnimate ? { opacity: 1 } : { opacity: 0 }}
                  transition={{
                    duration: 0.14,
                    delay: delay + spaceIdx * resolvedStep,
                  }}
                >
                  {token}
                </motion.span>
              );
            }
            const chars = Array.from(token);
            return (
              <span
                key={`w-${tIdx}`}
                aria-hidden="true"
                className="inline-block whitespace-nowrap"
              >
                {chars.map((ch, cIdx) => {
                  const charIdx = runningIndex++;
                  return (
                    <motion.span
                      key={`c-${tIdx}-${cIdx}`}
                      className="inline-block will-change-transform"
                      initial={{ opacity: 0, y: 6, x: -2 }}
                      animate={
                        shouldAnimate
                          ? { opacity: 1, y: 0, x: 0 }
                          : { opacity: 0, y: 6, x: -2 }
                      }
                      transition={{
                        duration: 0.24,
                        delay: delay + charIdx * resolvedStep,
                        ease: RISE_EASE,
                      }}
                    >
                      {ch}
                    </motion.span>
                  );
                })}
              </span>
            );
          })
        : tokens.map((token, tIdx) => {
            if (/^\s+$/.test(token)) {
              return (
                <React.Fragment key={`sp-${tIdx}`}>{token}</React.Fragment>
              );
            }
            const wordIdx = runningIndex++;
            return (
              <span
                key={`wd-${tIdx}`}
                aria-hidden="true"
                className="inline-block overflow-hidden align-bottom py-[0.04em] -my-[0.04em]"
              >
                <motion.span
                  className="inline-block will-change-transform"
                  initial={{ opacity: 0, y: "65%", x: -3 }}
                  animate={
                    shouldAnimate
                      ? { opacity: 1, y: "0%", x: 0 }
                      : { opacity: 0, y: "65%", x: -3 }
                  }
                  transition={{
                    duration: 0.34,
                    delay: delay + wordIdx * resolvedStep,
                    ease: RISE_EASE,
                  }}
                >
                  {token}
                </motion.span>
              </span>
            );
          })}

      {showCursor ? (
        <motion.span
          aria-hidden="true"
          className={cn(
            "inline-block w-[2px] h-[0.9em] ml-1 align-middle rounded-full",
            cursorClassName
          )}
          initial={{ opacity: 0 }}
          animate={
            shouldAnimate
              ? { opacity: [0, 1, 1, 0, 1, 0] }
              : { opacity: 0 }
          }
          transition={{
            duration: Math.max(0.7, totalSteps * resolvedStep + 0.55),
            delay,
            times: [0, 0.08, 0.55, 0.72, 0.86, 1],
          }}
        />
      ) : null}
    </Component>
  );
}

/**
 * Smooth rise-in + eased count-up numeric display for live liquidity, market counts,
 * portfolio balances, and interactive simulator readouts.
 */
export function AnimatedMetricValue({
  value,
  prefix = "",
  suffix = "",
  decimals = 0,
  duration = 1050,
  delay = 0,
  mode = "inView",
  placeholder = "…",
  className,
}: {
  value: number | null | undefined;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  duration?: number;
  delay?: number;
  mode?: "mount" | "inView";
  placeholder?: string;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(ref, { once: true, amount: "some" });
  const prefersReducedMotion = useReducedMotion();
  const shouldStart = prefersReducedMotion || mode === "mount" || inView;

  const [display, setDisplay] = useState<number>(
    prefersReducedMotion && value !== null && value !== undefined ? value : 0
  );
  const prevValueRef = useRef<number>(0);

  useEffect(() => {
    if (value === null || value === undefined || !Number.isFinite(value)) return;
    if (!shouldStart) return;

    if (prefersReducedMotion) {
      prevValueRef.current = value;
      setDisplay(value);
      return;
    }

    const from = prevValueRef.current;
    const to = value;
    if (from === to) {
      setDisplay(to);
      return;
    }

    let rafId = 0;
    let startTime: number | null = null;
    const delayMs = Math.max(0, delay * 1000);
    const timeoutId = window.setTimeout(() => {
      const tick = (now: number) => {
        if (startTime === null) startTime = now;
        const elapsed = now - startTime;
        const progress = Math.min(1, elapsed / Math.max(120, duration));
        // Quartic ease-out for crisp landing on the final figure
        const eased = 1 - Math.pow(1 - progress, 4);
        const current = from + (to - from) * eased;
        setDisplay(current);

        if (progress < 1) {
          rafId = window.requestAnimationFrame(tick);
        } else {
          prevValueRef.current = to;
          setDisplay(to);
        }
      };
      rafId = window.requestAnimationFrame(tick);
    }, from === 0 ? delayMs : 0);

    return () => {
      window.clearTimeout(timeoutId);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [value, shouldStart, duration, delay, prefersReducedMotion]);

  const formatted = useMemo(() => {
    if (value === null || value === undefined || !Number.isFinite(value)) {
      return placeholder;
    }
    return `${prefix}${display.toLocaleString("en-US", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })}${suffix}`;
  }, [value, display, prefix, suffix, decimals, placeholder]);

  return (
    <span ref={ref} className="inline-block overflow-hidden align-bottom">
      <motion.span
        className={cn("inline-block tabular-nums will-change-transform", className)}
        initial={prefersReducedMotion ? false : { y: "95%", opacity: 0 }}
        animate={
          shouldStart
            ? { y: "0%", opacity: 1 }
            : { y: "95%", opacity: 0 }
        }
        transition={{
          duration: 0.52,
          delay,
          ease: RISE_EASE,
        }}
      >
        {formatted}
      </motion.span>
    </span>
  );
}
