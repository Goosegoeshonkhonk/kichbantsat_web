import { eq } from "drizzle-orm";
import type { Db } from "@/db/client";
import { loginAttempts } from "@/db/schema";
import type { LockoutState } from "../domain/lockout";

export async function getLockout(tx: Db, emailHash: string): Promise<LockoutState | null> {
  const [row] = await tx.select().from(loginAttempts).where(eq(loginAttempts.emailHash, emailHash));
  return row ? { failedCount: row.failedCount, windowStart: row.windowStart, lockedUntil: row.lockedUntil } : null;
}

export async function saveLockout(tx: Db, emailHash: string, s: LockoutState): Promise<void> {
  const values = { failedCount: s.failedCount, windowStart: s.windowStart, lockedUntil: s.lockedUntil };
  await tx.insert(loginAttempts).values({ emailHash, ...values }).onConflictDoUpdate({ target: loginAttempts.emailHash, set: values });
}
