export type SessionReadinessInput = {
  partySize: number;
  minimumPlayers: number | null;
  scenarioConfirmed: boolean;
  bookings: { status: string; depositExempt: boolean; receivedAmount: number }[];
  hasAssignedGuide: boolean;
  hasRoom: boolean;
};

export function getSessionReadiness(input: SessionReadinessInput) {
  const bookings = input.bookings.filter((booking) => booking.status !== "cancelled");
  const depositsReady = bookings.length > 0 && bookings.every((booking) => booking.status === "confirmed" && (booking.depositExempt || booking.receivedAmount > 0));
  const checks = {
    enoughPlayers: input.minimumPlayers !== null && input.partySize >= input.minimumPlayers,
    deposits: depositsReady,
    scenario: input.scenarioConfirmed,
    guide: input.hasAssignedGuide,
    room: input.hasRoom,
  };
  return { checks, ready: Object.values(checks).every(Boolean) };
}
