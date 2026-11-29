import { eq, sql } from "drizzle-orm";
import { withService } from "@/db/client";
import { systemHeartbeat } from "@/db/schema";

export type HeartbeatKey = "cron.tick" | "test.heartbeat";

/** When the job named `key` last ran, or null if it never did. Throws if the database is unreachable. */
export async function getHeartbeat(key: HeartbeatKey): Promise<Date | null> {
  const [row] = await withService((tx) => tx.select({ at: systemHeartbeat.at }).from(systemHeartbeat).where(eq(systemHeartbeat.key, key)));
  return row?.at ?? null;
}

/** Records that `key` ran now. An upsert, so two concurrent ticks never hit a unique violation. */
export async function touchHeartbeat(key: HeartbeatKey): Promise<void> {
  await withService((tx) =>
    tx.insert(systemHeartbeat).values({ key }).onConflictDoUpdate({ target: systemHeartbeat.key, set: { at: sql`now()` } }),
  );
}
