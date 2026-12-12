import { describe, expect, it } from "vitest";
import { parseSheetsSyncConfig } from "@/modules/exports/domain/sheets-sync";
import { signSheetsSyncEnvelope, verifySheetsSyncEnvelope } from "@/modules/exports/integrations/google-sheets-signature";

const secret = "local-test-secret-that-is-at-least-32-characters";
const input = {
  version: 1 as const,
  eventId: "outbox:42",
  type: "booking.upsert" as const,
  timestamp: 1_800_000_000,
  records: [{ sheet: "Bookings" as const, key: "booking-1", values: { booking_code: "KBS-123", customer_name: "Nguyễn An", player_count: 5 } }],
};

describe("Google Sheets sync envelope", () => {
  it("signs and verifies stable payloads independent of object key order", () => {
    const envelope = signSheetsSyncEnvelope(input, secret);
    const reordered = {
      signature: envelope.signature,
      records: [{ values: { player_count: 5, customer_name: "Nguyễn An", booking_code: "KBS-123" }, key: "booking-1", sheet: "Bookings" }],
      timestamp: input.timestamp,
      type: input.type,
      eventId: input.eventId,
      version: input.version,
    };
    expect(verifySheetsSyncEnvelope(envelope, secret, input.timestamp)).toBe(true);
    expect(verifySheetsSyncEnvelope(reordered, secret, input.timestamp)).toBe(true);
  });

  it("rejects modified payloads, wrong secrets, and stale timestamps", () => {
    const envelope = signSheetsSyncEnvelope(input, secret);
    expect(verifySheetsSyncEnvelope({ ...envelope, records: [] }, secret, input.timestamp)).toBe(false);
    expect(verifySheetsSyncEnvelope(envelope, `${secret}-wrong`, input.timestamp)).toBe(false);
    expect(verifySheetsSyncEnvelope(envelope, secret, input.timestamp + 301)).toBe(false);
  });

  it("requires a sufficiently long shared secret", () => {
    expect(() => signSheetsSyncEnvelope(input, "too-short")).toThrow(/32/);
    expect(verifySheetsSyncEnvelope(signSheetsSyncEnvelope(input, secret), "short", input.timestamp)).toBe(false);
  });

  it("enables only a valid HTTPS Google Apps Script deployment with a long secret", () => {
    expect(parseSheetsSyncConfig({
      enabled: "1",
      url: "https://script.google.com/macros/s/deployment-id/exec",
      secret,
    })).toEqual({ url: "https://script.google.com/macros/s/deployment-id/exec", secret });
    expect(parseSheetsSyncConfig({ enabled: "0", url: "https://script.google.com/macros/s/id/exec", secret })).toBeNull();
    expect(parseSheetsSyncConfig({ enabled: "1", url: "http://script.google.com/macros/s/id/exec", secret })).toBeNull();
    expect(parseSheetsSyncConfig({ enabled: "1", url: "https://example.com/hook", secret })).toBeNull();
    expect(parseSheetsSyncConfig({ enabled: "1", url: "https://script.google.com/macros/s/id/exec", secret: "short" })).toBeNull();
    expect(parseSheetsSyncConfig({ enabled: "1", url: "https://user:pass@script.google.com/macros/s/id/exec", secret })).toBeNull();
  });

  it("verifies the signed inbound note-edit event type", () => {
    const envelope = signSheetsSyncEnvelope({
      version: 1,
      eventId: "sheet:edit-42",
      type: "booking.sheet-edit",
      timestamp: input.timestamp,
      records: [{ sheet: "Bookings", key: "booking-1", values: { internal_note: "Gọi lại" } }],
    }, secret);
    expect(verifySheetsSyncEnvelope(envelope, secret, input.timestamp)).toBe(true);
  });
});
