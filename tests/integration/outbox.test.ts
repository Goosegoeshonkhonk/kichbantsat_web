import { inArray } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { withService } from "@/db/client";
import { outboxEvents } from "@/db/schema";
import { drainOutbox, enqueue, touchHeartbeat } from "@/modules/system";

const createdIds: number[] = [];

describe.skipIf(!process.env.DATABASE_URL)("system outbox", () => {
  afterAll(async () => {
    if (createdIds.length) await withService((tx) => tx.delete(outboxEvents).where(inArray(outboxEvents.id, createdIds)));
  });

  it("marks unknown event types dead and delivers registered handlers once under concurrent drains", async () => {
    const ids = await withService(async (tx) => {
      const created = [];
      created.push(await enqueue(tx, "system.noop"));
      created.push(await enqueue(tx, "system.noop"));
      created.push(await enqueue(tx, "unknown.type"));
      for (let i = 0; i < 20; i += 1) created.push(await enqueue(tx, "test.concurrent", { i }));
      return created;
    });
    createdIds.push(...ids);

    const delivered: string[] = [];
    const handlers = { "test.concurrent": async (_payload: unknown, context: { idempotencyKey: string }) => { delivered.push(context.idempotencyKey); } };
    await Promise.all([drainOutbox({ limit: 12, handlers }), drainOutbox({ limit: 12, handlers })]);

    const rows = await withService((tx) => tx.select({ id: outboxEvents.id, status: outboxEvents.status }).from(outboxEvents).where(inArray(outboxEvents.id, ids)));
    expect(rows).toHaveLength(ids.length);
    expect(rows.find((row) => row.id === ids[2])?.status).toBe("dead");
    expect(rows.filter((row) => ids.slice(3).includes(row.id) && row.status === "done")).toHaveLength(20);
    expect(new Set(delivered).size).toBe(20);
  });

  it("reclaims an expired lease with the stable idempotency key and schedules bounded retry", async () => {
    const [crashedId, retryId, terminalId] = await withService(async (tx) => {
      const [crashed] = await tx.insert(outboxEvents).values({
        type: "test.recovered", status: "processing", attempts: 1, claimToken: crypto.randomUUID(),
        leaseUntil: new Date(Date.now() - 1_000),
      }).returning({ id: outboxEvents.id });
      const retry = await enqueue(tx, "test.retry");
      const [terminal] = await tx.insert(outboxEvents).values({ type: "test.terminal", attempts: 4 }).returning({ id: outboxEvents.id });
      return [crashed.id, retry, terminal.id];
    });
    createdIds.push(crashedId, retryId, terminalId);

    let seenKey = "";
    await drainOutbox({
      limit: 50,
      handlers: {
        "test.recovered": async (_payload, context) => { seenKey = context.idempotencyKey; },
        "test.retry": async () => { throw new Error("temporary provider failure"); },
        "test.terminal": async () => { throw new Error("terminal provider failure"); },
      },
    });

    const rows = await withService((tx) => tx.select().from(outboxEvents).where(inArray(outboxEvents.id, [crashedId, retryId, terminalId])));
    const recovered = rows.find((row) => row.id === crashedId)!;
    const retry = rows.find((row) => row.id === retryId)!;
    const terminal = rows.find((row) => row.id === terminalId)!;
    expect(seenKey).toBe(`outbox:${crashedId}`);
    expect(recovered.status).toBe("done");
    expect(retry.status).toBe("pending");
    expect(retry.attempts).toBe(1);
    expect(retry.runAt.getTime()).toBeGreaterThan(Date.now());
    expect(terminal.status).toBe("dead");
    expect(terminal.attempts).toBe(5);
  });

  it("keeps heartbeat upserts safe under concurrent cron ticks", async () => {
    await expect(Promise.all([touchHeartbeat("test.heartbeat"), touchHeartbeat("test.heartbeat")])).resolves.toBeDefined();
  });
});
