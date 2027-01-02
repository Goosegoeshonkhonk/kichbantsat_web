export const UNCONTACTED_BOOKING_REMINDER_WINDOWS = [
  { automationKey: "booking_contact_12h", lowerMinutes: 715, upperMinutes: 725 },
  { automationKey: "booking_contact_2h", lowerMinutes: 115, upperMinutes: 125 },
] as const;

export function isUncontactedBookingReminder(automationKey: string) {
  return UNCONTACTED_BOOKING_REMINDER_WINDOWS.some((window) => window.automationKey === automationKey);
}

/** Sent once, right after a guest books. Like the reminders, it asks the staff to contact the guest. */
const NEW_BOOKING_ALERT = "booking_new";

export function shouldDispatchUncontactedBookingReminder(automationKey: string, bookingStatus: string) {
  const asksForContact = automationKey === NEW_BOOKING_ALERT || isUncontactedBookingReminder(automationKey);
  return !asksForContact || bookingStatus === "awaiting_contact";
}
