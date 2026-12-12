export const BOOKING_SUBMIT_LIMIT = 10;
export const BOOKING_SUBMIT_WINDOW_MINUTES = 15;

export function isBookingSubmitLimitExceeded(attempts: number) {
  return attempts > BOOKING_SUBMIT_LIMIT;
}
