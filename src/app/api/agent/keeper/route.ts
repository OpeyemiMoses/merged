import { NextRequest, NextResponse } from "next/server";
import { isAddress, type Address } from "viem";
import { runAutonomousKeeperCycle } from "@/lib/agent/keeperRunner";

let lastExecutionTimestamp = 0;
const MIN_EXECUTION_INTERVAL_MS = 8_000;

export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const borrowerParam = url.searchParams.get("borrower");
    const extraBorrowers: Address[] =
      borrowerParam && isAddress(borrowerParam) ? [borrowerParam as Address] : [];

    // Support Vercel Cron calling GET /api/agent/keeper?cron=1
    const isCron = url.searchParams.get("cron") === "1";
    const cronSecret = process.env.CRON_SECRET?.trim();
    const authHeader = request.headers.get("authorization");
    const cronAuthorized = !cronSecret || authHeader === `Bearer ${cronSecret}`;

    const summary = await runAutonomousKeeperCycle({
      executeEligible: isCron && cronAuthorized,
      extraBorrowers,
    });

    return NextResponse.json(summary);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Keeper scan failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const now = Date.now();
    if (now - lastExecutionTimestamp < MIN_EXECUTION_INTERVAL_MS) {
      const waitSec = Math.ceil((MIN_EXECUTION_INTERVAL_MS - (now - lastExecutionTimestamp)) / 1000);
      return NextResponse.json(
        { error: `Autonomous keeper recently ran. Try again in ${waitSec}s.` },
        { status: 429 }
      );
    }

    const body = (await request.json().catch(() => ({}))) as { borrower?: string };
    const extraBorrowers: Address[] =
      body.borrower && isAddress(body.borrower) ? [body.borrower as Address] : [];

    lastExecutionTimestamp = now;
    const summary = await runAutonomousKeeperCycle({
      executeEligible: true,
      extraBorrowers,
    });

    return NextResponse.json(summary);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Keeper execution failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
