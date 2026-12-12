import { describe, expect, it } from "vitest";
import { BOOKING_SUBMIT_LIMIT, BOOKING_SUBMIT_WINDOW_MINUTES, isBookingSubmitLimitExceeded } from "@/modules/booking/domain/submit-rate-limit";

describe("public booking submission rate limit", () => {
  it("allows up to ten attempts in a fifteen-minute window", () => {
    expect(BOOKING_SUBMIT_LIMIT).toBe(10);
    expect(BOOKING_SUBMIT_WINDOW_MINUTES).toBe(15);
    expect(isBookingSubmitLimitExceeded(10)).toBe(false);
    expect(isBookingSubmitLimitExceeded(11)).toBe(true);
  });
});
