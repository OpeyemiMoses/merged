import fs from "node:fs";
import path from "node:path";
import { runAutonomousKeeperCycle } from "../src/lib/agent/keeperRunner";

// Load local .env if present (never logs keys)
const envPath = path.resolve(process.cwd(), ".env");
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, "utf8").split("\n");
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const k = trimmed.slice(0, eq).trim();
    const v = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[k]) process.env[k] = v;
  }
}

const INTERVAL_MS = Number(process.env.AGENT_KEEPER_INTERVAL_MS || 20_000);

async function tick() {
  try {
    const res = await runAutonomousKeeperCycle({ executeEligible: true });
    console.log(
      `[${res.scannedAt}] Keeper=${res.keeperAddress ?? "read-only"} (${res.keeperEthBalance ?? "n/a"}) | Armed=${res.armedPoliciesCount} | Eligible=${res.eligibleCount} | Executed=${res.executions.length}`
    );
    for (const ex of res.executions) {
      console.log(
        `  -> [${ex.status.toUpperCase()}] ${ex.marketName} borrower=${ex.borrower} repaid=${ex.repaidFormatted} tx=${ex.txHash ?? "none"} ${ex.reason ?? ""}`
      );
    }
  } catch (err) {
    console.error("[Keeper Tick Error]", err instanceof Error ? err.message : err);
  }
}

console.log(`Merged Autonomous Repay Keeper started (polling every ${INTERVAL_MS / 1000}s on Base Sepolia)...`);
void tick();
setInterval(() => {
  void tick();
}, INTERVAL_MS);
