import { describe, expect, it } from "vitest";
import { normalizeVnPhone } from "@/contracts/phone";
import { bookingLookupSchema, publicBookingSchema } from "@/contracts/booking";
import { isDurationSupported, isPlayerCountSupported, parseVietnamLocalDateTime } from "@/modules/booking";

describe("public booking validation", () => {
  it("normalizes Vietnamese phone numbers without accepting invalid forms", () => {
    expect(normalizeVnPhone("+84 912-345-678")).toBe("0912345678");
    expect(normalizeVnPhone("0912.345.678")).toBe("0912345678");
    expect(normalizeVnPhone("1234567890")).toBeNull();
  });

  it("lets a group smaller than the script's minimum join a shared session (ghép lẻ), up to the script's maximum", () => {
    expect(isPlayerCountSupported(1, 1, 6)).toBe(true);
    expect(isPlayerCountSupported(2, 1, 6)).toBe(true);
    expect(isPlayerCountSupported(6, 1, 6)).toBe(true);
    expect(isPlayerCountSupported(7, 1, 6)).toBe(false);
    expect(isPlayerCountSupported(0, 1, 6)).toBe(false);
    expect(isPlayerCountSupported(2.5, 1, 6)).toBe(false);
  });

  it("asks a whole team (nguyên team) to bring at least the script's minimum", () => {
    expect(isPlayerCountSupported(4, 4, 6)).toBe(true);
    expect(isPlayerCountSupported(3, 4, 6)).toBe(false);
    expect(isPlayerCountSupported(6.5, 4, 8)).toBe(false);
  });

  it("requires a slot long enough for the full scenario duration", () => {
    expect(isDurationSupported(240, 210)).toBe(true);
    expect(isDurationSupported(180, 210)).toBe(false);
  });

  it("requires valid ids and explicit contact consent", () => {
    const valid = { locationId: crypto.randomUUID(), scenarioId: crypto.randomUUID(), slotId: crypto.randomUUID(), name: "Minh", phone: "+84 912 345 678", playerCount: "4", npcRequested: false, costumeRequested: false, consent: true };
    expect(publicBookingSchema.safeParse(valid).success).toBe(true);
    const join = { ...valid, mode: "join", contactChannel: "email", phone: "0test@example.com" };
    expect(publicBookingSchema.safeParse(join).success).toBe(true);
    expect(publicBookingSchema.safeParse({...join, contactChannel:"phone"}).success).toBe(false);
    expect(publicBookingSchema.safeParse({...join, firstTime:true}).success).toBe(false);
    expect(publicBookingSchema.safeParse({...join, contactChannel:"messenger", phone:"facebook.com/nguoichoi"}).success).toBe(true);
    expect(publicBookingSchema.safeParse({ ...valid, consent: false }).success).toBe(false);
  });

  it("interprets admin schedule input in Vietnam time and rejects impossible dates", () => {
    expect(parseVietnamLocalDateTime("2027-01-02T14:30")?.toISOString()).toBe("2027-01-02T07:30:00.000Z");
    expect(parseVietnamLocalDateTime("2027-02-30T14:30")).toBeNull();
    expect(parseVietnamLocalDateTime("tomorrow")).toBeNull();
  });

  it("requires both a well-formed reservation code and a Vietnamese phone for lookup", () => {
    expect(bookingLookupSchema.safeParse({ code: "kbs-23456789", phone: "+84 912 345 678" }).success).toBe(true);
    expect(bookingLookupSchema.safeParse({ code: "KBS-00000000", phone: "0912345678" }).success).toBe(false);
  });
});
