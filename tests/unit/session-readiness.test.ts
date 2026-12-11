import { describe, expect, it } from "vitest";
import { getSessionReadiness } from "@/modules/booking";

const readySession = {
  partySize: 5,
  minimumPlayers: 4,
  scenarioConfirmed: true,
  bookings: [{ status: "confirmed", depositExempt: false, receivedAmount: 50_000 }],
  hasAssignedGuide: true,
  hasRoom: true,
};

describe("session export readiness", () => {
  it("allows export only when all five operational checks pass", () => {
    expect(getSessionReadiness(readySession)).toEqual({
      checks: { enoughPlayers: true, deposits: true, scenario: true, guide: true, room: true },
      ready: true,
    });
  });

  it("requires every active booking to be contact-confirmed and paid or exempt", () => {
    expect(getSessionReadiness({ ...readySession, bookings: [
      ...readySession.bookings,
      { status: "awaiting_contact", depositExempt: true, receivedAmount: 0 },
    ] }).checks.deposits).toBe(false);
    expect(getSessionReadiness({ ...readySession, bookings: [{ status: "confirmed", depositExempt: false, receivedAmount: 0 }] }).checks.deposits).toBe(false);
    expect(getSessionReadiness({ ...readySession, bookings: [{ status: "confirmed", depositExempt: true, receivedAmount: 0 }] }).checks.deposits).toBe(true);
  });

  it("ignores cancelled bookings and still requires at least one active booking", () => {
    expect(getSessionReadiness({ ...readySession, bookings: [{ status: "cancelled", depositExempt: false, receivedAmount: 0 }] }).checks.deposits).toBe(false);
    expect(getSessionReadiness({ ...readySession, bookings: [
      ...readySession.bookings,
      { status: "cancelled", depositExempt: false, receivedAmount: 0 },
    ] }).checks.deposits).toBe(true);
  });

  it("reports each missing operational prerequisite", () => {
    expect(getSessionReadiness({ ...readySession, partySize: 2, scenarioConfirmed: false, hasAssignedGuide: false, hasRoom: false })).toEqual({
      checks: { enoughPlayers: false, deposits: true, scenario: false, guide: false, room: false },
      ready: false,
    });
  });
});
