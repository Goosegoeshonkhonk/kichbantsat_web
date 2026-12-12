import { createHmac, timingSafeEqual } from "node:crypto";
import type { SheetsSyncEnvelope, UnsignedSheetsSyncEnvelope } from "../domain/sheets-sync";

function stableJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(",")}]`;
  if (value && typeof value === "object") {
    const entries = Object.entries(value).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
    return `{${entries.map(([key, entry]) => `${JSON.stringify(key)}:${stableJson(entry)}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

export function signSheetsSyncEnvelope(input: UnsignedSheetsSyncEnvelope, secret: string): SheetsSyncEnvelope {
  if (secret.length < 32) throw new Error("Sheets sync secret must contain at least 32 characters");
  return { ...input, signature: createHmac("sha256", secret).update(stableJson(input), "utf8").digest("hex") };
}

export function verifySheetsSyncEnvelope(
  envelope: unknown,
  secret: string,
  nowSeconds = Math.floor(Date.now() / 1000),
): envelope is SheetsSyncEnvelope {
  if (!envelope || typeof envelope !== "object" || secret.length < 32) return false;
  const candidate = envelope as Partial<SheetsSyncEnvelope>;
  if (
    candidate.version !== 1 ||
    typeof candidate.eventId !== "string" || !candidate.eventId || candidate.eventId.length > 128 ||
    (candidate.type !== "booking.upsert" && candidate.type !== "session.upsert" && candidate.type !== "booking.sheet-edit") ||
    !Number.isSafeInteger(candidate.timestamp) || Math.abs(nowSeconds - Number(candidate.timestamp)) > 300 ||
    !Array.isArray(candidate.records) || candidate.records.length > 100 ||
    typeof candidate.signature !== "string" || !/^[0-9a-f]{64}$/.test(candidate.signature)
  ) return false;
  const { signature, ...unsigned } = candidate;
  try {
    const expected = createHmac("sha256", secret).update(stableJson(unsigned), "utf8").digest();
    const actual = Buffer.from(signature, "hex");
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}
