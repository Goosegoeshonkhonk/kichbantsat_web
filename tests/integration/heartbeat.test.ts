import { eq } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { withService } from "@/db/client";
import { systemHeartbeat } from "@/db/schema";
import { getHeartbeat, touchHeartbeat } from "@/modules/system";

const key = "test.heartbeat" as const;

describe.skipIf(!process.env.DATABASE_URL)("system heartbeat", () => {
  afterAll(() => withService((tx) => tx.delete(systemHeartbeat).where(eq(systemHeartbeat.key, key))));

  it("is null before the first touch and recent after it", async () => {
    await withService((tx) => tx.delete(systemHeartbeat).where(eq(systemHeartbeat.key, key)));
    expect(await getHeartbeat(key)).toBeNull();
    await touchHeartbeat(key);
    const at = await getHeartbeat(key);
    expect(at).toBeInstanceOf(Date);
    expect(Math.abs(Date.now() - at!.getTime())).toBeLessThan(60_000);
  });

  it("survives two touches at the same time (Review Focus 4)", async () => {
    await expect(Promise.all([touchHeartbeat(key), touchHeartbeat(key)])).resolves.toBeDefined();
  });
});
