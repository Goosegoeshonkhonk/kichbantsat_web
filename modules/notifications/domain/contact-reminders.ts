export const UNCONTACTED_BOOKING_REMINDER_WINDOWS = [
  { automationKey: "booking_contact_12h", lowerMinutes: 715, upperMinutes: 725 },
  { automationKey: "booking_contact_2h", lowerMinutes: 115, upperMinutes: 125 },
] as const;

export function isUncontactedBookingReminder(automationKey: string) {
  return UNCONTACTED_BOOKING_REMINDER_WINDOWS.some((window) => window.automationKey === automationKey);
}

export function shouldDispatchUncontactedBookingReminder(automationKey: string, bookingStatus: string) {
  return !isUncontactedBookingReminder(automationKey) || bookingStatus === "awaiting_contact";
}
