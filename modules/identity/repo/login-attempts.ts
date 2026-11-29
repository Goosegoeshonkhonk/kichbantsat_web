import { eq } from "drizzle-orm";
import type { Db } from "@/db/client";
import { loginAttempts } from "@/db/schema";
import { type LockoutState, nextLockoutState } from "../domain/lockout";

export async function getLockout(tx: Db, emailHash: string): Promise<LockoutState | null> {
  const [row] = await tx.select().from(loginAttempts).where(eq(loginAttempts.emailHash, emailHash));
  return row ? { failedCount: row.failedCount, windowStart: row.windowStart, lockedUntil: row.lockedUntil } : null;
}

export async function saveLockout(tx: Db, emailHash: string, s: LockoutState): Promise<void> {
  const values = { failedCount: s.failedCount, windowStart: s.windowStart, lockedUntil: s.lockedUntil };
  await tx.insert(loginAttempts).values({ emailHash, ...values }).onConflictDoUpdate({ target: loginAttempts.emailHash, set: values });
}

/**
 * Records one failed login atomically. The row is created if missing and then locked FOR UPDATE, so
 * simultaneous wrong guesses are counted one after another instead of all writing the same count.
 * Call inside its own transaction (withService).
 */
export async function recordFailure(tx: Db, emailHash: string, now: Date): Promise<LockoutState> {
  await tx.insert(loginAttempts).values({ emailHash, failedCount: 0, windowStart: now }).onConflictDoNothing();
  const [row] = await tx.select().from(loginAttempts).where(eq(loginAttempts.emailHash, emailHash)).for("update");
  const next = nextLockoutState(
    { failedCount: row.failedCount, windowStart: row.windowStart, lockedUntil: row.lockedUntil },
    now,
    "fail",
  );
  await tx
    .update(loginAttempts)
    .set({ failedCount: next.failedCount, windowStart: next.windowStart, lockedUntil: next.lockedUntil })
    .where(eq(loginAttempts.emailHash, emailHash));
  return next;
}
