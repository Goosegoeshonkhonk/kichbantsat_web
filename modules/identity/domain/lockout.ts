/** Spec 7.1: 10 failed logins within 15 minutes lock the account for 15 minutes. */
export const LOCKOUT_MAX_FAILS = 10;
export const LOCKOUT_WINDOW_MS = 15 * 60 * 1000;
export const LOCKOUT_DURATION_MS = 15 * 60 * 1000;

export type LockoutState = { failedCount: number; windowStart: Date; lockedUntil: Date | null };

export function isLocked(s: LockoutState | null, now: Date): boolean {
  return s?.lockedUntil != null && now.getTime() < s.lockedUntil.getTime();
}

export function nextLockoutState(s: LockoutState | null, now: Date, outcome: "fail" | "success"): LockoutState {
  if (outcome === "success") return { failedCount: 0, windowStart: now, lockedUntil: null };

  const windowExpired = !s || now.getTime() - s.windowStart.getTime() > LOCKOUT_WINDOW_MS;
  const failedCount = windowExpired ? 1 : s.failedCount + 1;
  const windowStart = windowExpired ? now : s.windowStart;
  const lockedUntil =
    failedCount >= LOCKOUT_MAX_FAILS ? new Date(now.getTime() + LOCKOUT_DURATION_MS) : windowExpired ? null : s.lockedUntil;
  return { failedCount, windowStart, lockedUntil };
}
