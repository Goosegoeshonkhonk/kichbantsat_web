import { describe, expect, it } from "vitest";
import { isUncontactedBookingReminder, shouldDispatchUncontactedBookingReminder, UNCONTACTED_BOOKING_REMINDER_WINDOWS } from "@/modules/notifications/domain/contact-reminders";

describe("uncontacted booking reminders", () => {
  it("uses one deduped staff reminder window at 12 hours and 2 hours", () => {
    expect(UNCONTACTED_BOOKING_REMINDER_WINDOWS).toEqual([
      { automationKey: "booking_contact_12h", lowerMinutes: 715, upperMinutes: 725 },
      { automationKey: "booking_contact_2h", lowerMinutes: 115, upperMinutes: 125 },
    ]);
  });

  it("only identifies the two staff follow-up automations", () => {
    expect(isUncontactedBookingReminder("booking_contact_12h")).toBe(true);
    expect(isUncontactedBookingReminder("booking_contact_2h")).toBe(true);
    expect(isUncontactedBookingReminder("reminder_24h")).toBe(false);
  });

  it("drops a queued follow-up after staff has contacted or cancelled the booking", () => {
    expect(shouldDispatchUncontactedBookingReminder("booking_contact_12h", "awaiting_contact")).toBe(true);
    expect(shouldDispatchUncontactedBookingReminder("booking_contact_12h", "confirmed")).toBe(false);
    expect(shouldDispatchUncontactedBookingReminder("booking_contact_2h", "cancelled")).toBe(false);
    expect(shouldDispatchUncontactedBookingReminder("reminder_24h", "confirmed")).toBe(true);
  });
});

describe("new booking alert", () => {
  it("is for the staff to act on, so it goes out only while nobody has contacted the guest", () => {
    expect(shouldDispatchUncontactedBookingReminder("booking_new", "awaiting_contact")).toBe(true);
    for (const status of ["confirmed", "cancelled"]) expect(shouldDispatchUncontactedBookingReminder("booking_new", status)).toBe(false);
  });
});
