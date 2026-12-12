import { concatHex, isHex, size, stringToHex, toHex, type Hex } from "viem";

/**
 * ERC-8021 Transaction Attribution 16-byte magic suffix ("8021" x 8).
 * Matches Base Builder Codes Schema 0 (`ox/erc8021` Attribution.toDataSuffix).
 */
export const ERC8021_MARKER = "0x80218021802180218021802180218021" as const;

const SCHEMA_ID_CANONICAL = "0x00" as const;

/**
 * Encodes one or more Base Builder Codes into an ERC-8021 Schema 0 data suffix:
 *   codes (ASCII, comma-delimited) || codesLength (1 byte) || schemaId (0x00) || ercMarker (16 bytes)
 */
export function encodeErc8021DataSuffix(codes: readonly string[]): Hex | null {
  const cleaned = codes.map((c) => c.trim()).filter(Boolean);
  if (cleaned.length === 0) return null;

  const joined = cleaned.join(",");
  const codesHex = stringToHex(joined);
  const byteLength = size(codesHex);
  if (byteLength === 0 || byteLength > 255) return null;

  const codesLengthHex = toHex(byteLength, { size: 1 });
  return concatHex([codesHex, codesLengthHex, SCHEMA_ID_CANONICAL, ERC8021_MARKER]);
}

/**
 * Resolves the configured Base Builder Code from NEXT_PUBLIC_BASE_BUILDER_CODE.
 * Accepts either a plain Builder Code (e.g. "bc_b7k3p9da") or a pre-encoded ERC-8021 hex suffix.
 * Defaults to the registered Merged Builder Code so every transaction is attributed out of the box.
 */
export const MERGED_BUILDER_CODE = "bc_gc42f3o2" as const;

export function getBuilderCodeSuffix(): Hex | null {
  const raw = process.env.NEXT_PUBLIC_BASE_BUILDER_CODE?.trim() || MERGED_BUILDER_CODE;
  if (raw.toLowerCase() === "off" || raw.toLowerCase() === "none") return null;

  if (isHex(raw) && raw.toLowerCase().endsWith(ERC8021_MARKER.slice(2))) {
    return raw;
  }

  return encodeErc8021DataSuffix(raw.split(","));
}

/**
 * Appends the configured ERC-8021 Base Builder Code suffix to transaction calldata.
 * Prevents double-appending if calldata already terminates with the ERC-8021 marker.
 */
export function appendBuilderCodeSuffix(data: Hex, suffix: Hex | null = getBuilderCodeSuffix()): Hex {
  if (!suffix) return data;
  if (data.toLowerCase().endsWith(ERC8021_MARKER.slice(2))) return data;
  return concatHex([data, suffix]);
}
