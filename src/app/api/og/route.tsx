import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";

export const runtime = "edge";

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const rawTitle = (searchParams.get("title") || "Merged").replace(/\s*\|\s*Merged$/i, "").trim();
  const title = rawTitle.slice(0, 64) || "Your stocks. Your liquidity.";
  const subtitle = (
    searchParams.get("subtitle") ||
    "Non-custodial lending for tokenized stocks on Base. Borrow USDC without selling your shares."
  ).slice(0, 150);
  const section = (searchParams.get("section") || "Base").slice(0, 28);

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background:
            "linear-gradient(135deg, #070B14 0%, #0A142D 52%, #0038C7 100%)",
          color: "#FFFFFF",
          fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
          position: "relative",
        }}
      >
        {/* Top Row: Merged Convergence Lens Logo + Section Label */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
            <svg width="56" height="56" viewBox="0 0 64 64" fill="none">
              <rect width="64" height="64" rx="16" fill="#090C12" />
              <circle cx="24" cy="32" r="15" fill="#0052FF" />
              <circle cx="40" cy="32" r="15" fill="#FFFFFF" />
              <ellipse cx="32" cy="32" rx="4.2" ry="11" fill="#60A5FA" />
              <ellipse cx="32" cy="32" rx="2.6" ry="8.5" fill="#FFFFFF" />
            </svg>
            <div
              style={{
                fontSize: "34px",
                fontWeight: 800,
                letterSpacing: "-0.04em",
                color: "#FFFFFF",
              }}
            >
              merged
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              padding: "10px 20px",
              borderRadius: "14px",
              background: "rgba(255, 255, 255, 0.12)",
              border: "1px solid rgba(255, 255, 255, 0.22)",
              fontSize: "20px",
              fontWeight: 600,
              color: "#E2ECFF",
            }}
          >
            <div
              style={{
                width: "10px",
                height: "10px",
                borderRadius: "999px",
                background: "#38BDF8",
              }}
            />
            <span>{section}</span>
          </div>
        </div>

        {/* Middle: Dynamic Page Title & Description */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "22px",
            maxWidth: "960px",
          }}
        >
          <div
            style={{
              fontSize: title.length > 34 ? "54px" : "66px",
              fontWeight: 800,
              lineHeight: 1.08,
              letterSpacing: "-0.035em",
              color: "#FFFFFF",
            }}
          >
            {title}
          </div>
          <div
            style={{
              fontSize: "26px",
              fontWeight: 400,
              lineHeight: 1.45,
              color: "rgba(226, 236, 255, 0.86)",
            }}
          >
            {subtitle}
          </div>
        </div>

        {/* Bottom Footer Strip */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            paddingTop: "24px",
            borderTop: "1px solid rgba(255, 255, 255, 0.16)",
            fontSize: "20px",
            color: "rgba(226, 236, 255, 0.72)",
          }}
        >
          <div style={{ display: "flex", gap: "28px" }}>
            <span>6 Live Tokenized Stocks</span>
            <span>·</span>
            <span>Open-Ended USDC Loans</span>
            <span>·</span>
            <span>24/7 Repay Agent</span>
          </div>
          <div style={{ fontWeight: 700, color: "#FFFFFF" }}>Base</div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    }
  );
}
