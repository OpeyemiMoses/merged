import { NextResponse } from "next/server";
import { runLivePriceRelay } from "@/lib/oracle/livePriceRelay";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  try {
    const report = await runLivePriceRelay({ syncOnchain: false });
    return NextResponse.json(report, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Live price check failed" },
      { status: 500 }
    );
  }
}

export async function POST() {
  try {
    const report = await runLivePriceRelay({ syncOnchain: true, minDeltaBps: 15 });
    return NextResponse.json(report, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Live price sync failed" },
      { status: 500 }
    );
  }
}
