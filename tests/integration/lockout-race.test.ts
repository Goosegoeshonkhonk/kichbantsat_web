import { createHash, randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { withService } from "@/db/client";
import { loginAttempts } from "@/db/schema";
import { LOCKOUT_MAX_FAILS } from "@/modules/identity/domain/lockout";
import { getLockout, recordFailure } from "@/modules/identity/repo/login-attempts";

const emailHash = createHash("sha256").update(`race-${randomUUID()}@example.test`).digest("hex");

describe.skipIf(!process.env.DATABASE_URL)("login lockout under concurrent failures", () => {
  afterAll(() => withService((tx) => tx.delete(loginAttempts).where(eq(loginAttempts.emailHash, emailHash))));

  it("counts every one of 15 simultaneous wrong passwords and locks the account", async () => {
    const now = new Date();
    await Promise.all(Array.from({ length: 15 }, () => withService((tx) => recordFailure(tx, emailHash, now))));
    const state = await withService((tx) => getLockout(tx, emailHash));
    expect(state?.failedCount).toBe(15);
    expect(state!.failedCount).toBeGreaterThanOrEqual(LOCKOUT_MAX_FAILS);
    expect(state?.lockedUntil).not.toBeNull();
  });
});
