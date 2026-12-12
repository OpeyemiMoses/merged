import { describe, expect, it } from "vitest";
import {
  appendBuilderCodeSuffix,
  encodeErc8021DataSuffix,
  ERC8021_MARKER,
} from "../../src/lib/contracts/builderCode";
import { convertRawToScaled, convertScaledToRaw } from "../../src/lib/b20/b20Adapter";

describe("ERC-8021 Base Builder Codes", () => {
  it("matches the official ox/erc8021 Schema 0 reference vector byte-for-byte", () => {
    const suffix = encodeErc8021DataSuffix(["baseapp", "morpho"]);
    expect(suffix).toBe("0x626173656170702c6d6f7270686f0e0080218021802180218021802180218021");
  });

  it("appends suffix cleanly and prevents double-appending", () => {
    const calldata = "0x095ea7b30000000000000000000000000000000000000000000000000000000000000001" as const;
    const suffix = encodeErc8021DataSuffix(["merged"]);
    expect(suffix).not.toBeNull();
    expect(suffix?.endsWith(ERC8021_MARKER.slice(2))).toBe(true);

    const once = appendBuilderCodeSuffix(calldata, suffix);
    const twice = appendBuilderCodeSuffix(once, suffix);
    expect(once.startsWith(calldata)).toBe(true);
    expect(once.endsWith(ERC8021_MARKER.slice(2))).toBe(true);
    expect(twice).toBe(once);
  });
});

describe("B20 multiplier math (ERC-8056 parity)", () => {
  it("converts raw and scaled balances cleanly with floor rounding", () => {
    const WAD = 10n ** 18n;
    const mult = 1_050000000000000000n; // 1.05x corporate-action multiplier
    const raw = 100_00000000n; // 100 shares at 8 decimals (live Coinbase B20 decimals)
    const scaled = convertRawToScaled(raw, mult);
    expect(scaled).toBe(105_00000000n);
    expect(convertScaledToRaw(scaled, mult)).toBe(raw);
    expect(convertRawToScaled(raw, WAD)).toBe(raw);
  });
});
