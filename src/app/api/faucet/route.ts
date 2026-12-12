import { NextResponse } from "next/server";
import { createWalletClient, http, isAddress, parseUnits, type Address, type Hex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { baseSepolia } from "viem/chains";
import { createBaseSepoliaPublicClient, getBaseSepoliaRpcUrl, getTxExplorerUrl } from "@/config/chains";
import { BASE_SEPOLIA_CONFIG } from "@/config/contracts";
import { MockB20TokenAbi, MockUSDCAbi } from "@/lib/contracts/abis";

const COOLDOWN_MS = 2 * 60 * 1000; // 2-minute cooldown per wallet
const lastClaimByAddress = new Map<string, number>();

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { address?: string };
    const recipient = body?.address?.trim();

    if (!recipient || !isAddress(recipient)) {
      return NextResponse.json({ error: "Provide a valid EVM wallet address." }, { status: 400 });
    }

    const key = recipient.toLowerCase();
    const now = Date.now();
    const prev = lastClaimByAddress.get(key) ?? 0;
    if (now - prev < COOLDOWN_MS) {
      const waitSec = Math.ceil((COOLDOWN_MS - (now - prev)) / 1000);
      return NextResponse.json(
        { error: `Faucet cooldown active. Please wait ${waitSec}s before claiming again.` },
        { status: 429 }
      );
    }

    const rawPk = process.env.DEPLOYER_PRIVATE_KEY?.trim();
    if (!rawPk) {
      return NextResponse.json(
        { error: "Server faucet key is not configured in this environment." },
        { status: 503 }
      );
    }

    const pk: Hex = rawPk.startsWith("0x") ? (rawPk as Hex) : (`0x${rawPk}` as Hex);
    const account = privateKeyToAccount(pk);
    const rpcUrl = getBaseSepoliaRpcUrl();
    const publicClient = createBaseSepoliaPublicClient(rpcUrl);
    const walletClient = createWalletClient({
      account,
      chain: baseSepolia,
      transport: http(rpcUrl),
    });

    // Fetch current nonce once and send 3 sequential mints cleanly
    const startNonce = await publicClient.getTransactionCount({
      address: account.address,
      blockTag: "pending",
    });

    const to = recipient as Address;

    const usdcHash = await walletClient.writeContract({
      address: BASE_SEPOLIA_CONFIG.contracts.usdc,
      abi: MockUSDCAbi,
      functionName: "mint",
      args: [to, parseUnits("10000", 6)],
      nonce: startNonce,
    });

    const aaplHash = await walletClient.writeContract({
      address: BASE_SEPOLIA_CONFIG.mockMarkets.mAAPL,
      abi: MockB20TokenAbi,
      functionName: "mint",
      args: [to, parseUnits("50", 18)],
      nonce: startNonce + 1,
    });

    const nvdaHash = await walletClient.writeContract({
      address: BASE_SEPOLIA_CONFIG.mockMarkets.mNVDA,
      abi: MockB20TokenAbi,
      functionName: "mint",
      args: [to, parseUnits("50", 18)],
      nonce: startNonce + 2,
    });

    // Wait for all 3 Base Sepolia receipts to confirm
    await Promise.all([
      publicClient.waitForTransactionReceipt({ hash: usdcHash }),
      publicClient.waitForTransactionReceipt({ hash: aaplHash }),
      publicClient.waitForTransactionReceipt({ hash: nvdaHash }),
    ]);

    lastClaimByAddress.set(key, now);

    return NextResponse.json({
      ok: true,
      recipient: to,
      minted: {
        mUSDC: "10,000",
        mAAPL: "50",
        mNVDA: "50",
      },
      transactions: {
        mUSDC: { hash: usdcHash, explorerUrl: getTxExplorerUrl(usdcHash) },
        mAAPL: { hash: aaplHash, explorerUrl: getTxExplorerUrl(aaplHash) },
        mNVDA: { hash: nvdaHash, explorerUrl: getTxExplorerUrl(nvdaHash) },
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Faucet mint failed";
    return NextResponse.json({ error: message.split("\n")[0] }, { status: 500 });
  }
}
