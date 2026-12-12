import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const outDir = path.join(rootDir, "contracts", "out");
const destFile = path.join(rootDir, "src", "lib", "contracts", "abis.ts");

const ARTIFACTS = [
  ["MarketRegistryAbi", "MarketRegistry.sol/MarketRegistry.json"],
  ["OracleAdapterAbi", "OracleAdapter.sol/OracleAdapter.json"],
  ["InterestRateModelAbi", "InterestRateModel.sol/InterestRateModel.json"],
  ["CollateralVaultAbi", "CollateralVault.sol/CollateralVault.json"],
  ["LendingPoolAbi", "LendingPool.sol/LendingPool.json"],
  ["SupplyVaultAbi", "SupplyVault.sol/SupplyVault.json"],
  ["PositionManagerAbi", "PositionManager.sol/PositionManager.json"],
  ["LiquidationEngineAbi", "LiquidationEngine.sol/LiquidationEngine.json"],
  ["ProtocolReserveAbi", "ProtocolReserve.sol/ProtocolReserve.json"],
  ["IB20TokenAbi", "IB20Token.sol/IB20Token.json"],
  ["MockB20TokenAbi", "MockB20Token.sol/MockB20Token.json"],
  ["MockUSDCAbi", "MockUSDC.sol/MockUSDC.json"],
  ["MergedTestnetFaucetAbi", "MergedTestnetFaucet.sol/MergedTestnetFaucet.json"],
  ["MergedRepayAgentAbi", "MergedRepayAgent.sol/MergedRepayAgent.json"],
  ["IAggregatorV3Abi", "IAggregatorV3.sol/IAggregatorV3.json"],
];

const lines = [
  "// AUTO-GENERATED from contracts/out by scripts/export-abis.mjs (do not hand-edit).",
  "",
];

for (const [exportName, relPath] of ARTIFACTS) {
  const fullPath = path.join(outDir, relPath);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`Missing Foundry artifact: ${fullPath}. Run 'cd contracts && forge build' first.`);
  }
  const artifact = JSON.parse(fs.readFileSync(fullPath, "utf8"));
  lines.push(`export const ${exportName} = ${JSON.stringify(artifact.abi, null, 2)} as const;`);
  lines.push("");
}

fs.mkdirSync(path.dirname(destFile), { recursive: true });
fs.writeFileSync(destFile, lines.join("\n"));
console.log(`Exported ${ARTIFACTS.length} typed ABIs to ${path.relative(rootDir, destFile)}`);
