import { and, asc, eq, inArray, isNull, lte, or, sql } from "drizzle-orm";
import { outboxEvents } from "@/db/schema";
import { withService, type Db } from "@/db/client";

const RETRY_MINUTES = [1, 5, 30, 120] as const;
const CLAIM_BATCH_SIZE = 5;
const DEFAULT_LEASE_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = RETRY_MINUTES.length + 1;
const DEAD_LETTER_NOTICE_TYPE = "system.dead_letter.notify";

export type OutboxContext = { eventId: string; idempotencyKey: string };
export type OutboxHandler = (payload: unknown, context: OutboxContext) => Promise<void>;
export type OutboxHandlers = Record<string, OutboxHandler>;

type ClaimedEvent = {
  id: number;
  type: string;
  payload: unknown;
  attempts: number;
  claimToken: string;
};

/** Add work in the same transaction as the domain change that caused it. */
export async function enqueue(tx: Db, type: string, payload: Record<string, unknown> = {}, dedupeKey?: string): Promise<number> {
  const rows = await tx.insert(outboxEvents).values({ type, payload, dedupeKey: dedupeKey ?? null })
    .onConflictDoNothing().returning({ id: outboxEvents.id });
  if (rows[0]) return rows[0].id;
  if (dedupeKey) {
    const [existing] = await tx.select({ id: outboxEvents.id }).from(outboxEvents).where(eq(outboxEvents.dedupeKey, dedupeKey));
    if (existing) return existing.id;
  }
  throw new Error("Outbox insert did not return a row");
}

/** Claims due work in one short transaction. The provider call always happens after this commits. */
async function claimOutbox(limit: number, leaseMs: number, eventIds?: readonly number[]): Promise<ClaimedEvent[]> {
  if (eventIds && eventIds.length === 0) return [];
  return withService(async (tx) => {
    const candidates = await tx
      .select({ id: outboxEvents.id })
      .from(outboxEvents)
      .where(
        and(
          or(
          and(eq(outboxEvents.status, "pending"), lte(outboxEvents.runAt, sql`now()`)),
          and(
            eq(outboxEvents.status, "processing"),
            or(isNull(outboxEvents.leaseUntil), lte(outboxEvents.leaseUntil, sql`now()`)),
          ),
          ),
          eventIds ? inArray(outboxEvents.id, [...eventIds]) : undefined,
        ),
      )
      .orderBy(asc(outboxEvents.id))
      .limit(limit)
      .for("update", { skipLocked: true });

    const claimed: ClaimedEvent[] = [];
    for (const { id } of candidates) {
      const claimToken = crypto.randomUUID();
      const [event] = await tx
        .update(outboxEvents)
        .set({
          status: "processing",
          attempts: sql`${outboxEvents.attempts} + 1`,
          claimToken,
          leaseUntil: sql`now() + ${leaseMs} * interval '1 millisecond'`,
        })
        .where(eq(outboxEvents.id, id))
        .returning({
          id: outboxEvents.id,
          type: outboxEvents.type,
          payload: outboxEvents.payload,
          attempts: outboxEvents.attempts,
          claimToken: outboxEvents.claimToken,
        });
      if (event?.claimToken) claimed.push(event as ClaimedEvent);
    }
    return claimed;
  });
}

async function markDone(event: ClaimedEvent): Promise<boolean> {
  const rows = await withService((tx) =>
    tx
      .update(outboxEvents)
      .set({ status: "done", claimToken: null, leaseUntil: null, lastError: null })
      .where(and(eq(outboxEvents.id, event.id), eq(outboxEvents.status, "processing"), eq(outboxEvents.claimToken, event.claimToken)))
      .returning({ id: outboxEvents.id }),
  );
  return rows.length > 0;
}

async function markDead(event: ClaimedEvent, reason: string): Promise<void> {
  await withService(async (tx) => {
    const marked = await tx
      .update(outboxEvents)
      .set({ status: "dead", claimToken: null, leaseUntil: null, lastError: reason.slice(0, 1000) })
      .where(and(eq(outboxEvents.id, event.id), eq(outboxEvents.status, "processing"), eq(outboxEvents.claimToken, event.claimToken)))
      .returning({ id: outboxEvents.id });
    if (marked.length && event.type !== DEAD_LETTER_NOTICE_TYPE) await enqueue(tx, DEAD_LETTER_NOTICE_TYPE, { eventId: event.id, eventType: event.type, attempts: event.attempts }, `dead-letter:${event.id}`);
  });
}

async function scheduleRetry(event: ClaimedEvent, error: unknown): Promise<void> {
  const message = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
  const terminal = event.attempts >= MAX_ATTEMPTS;
  const retryMinutes = RETRY_MINUTES[Math.min(event.attempts - 1, RETRY_MINUTES.length - 1)];
  await withService(async (tx) => {
    const updated = await tx
      .update(outboxEvents)
      .set({
        status: terminal ? "dead" : "pending",
        ...(terminal ? {} : { runAt: sql`now() + ${retryMinutes} * interval '1 minute'` }),
        claimToken: null,
        leaseUntil: null,
        lastError: message.slice(0, 1000),
      })
      .where(and(eq(outboxEvents.id, event.id), eq(outboxEvents.status, "processing"), eq(outboxEvents.claimToken, event.claimToken)))
      .returning({ id: outboxEvents.id });
    if (terminal && updated.length && event.type !== DEAD_LETTER_NOTICE_TYPE) {
      await enqueue(tx, DEAD_LETTER_NOTICE_TYPE, { eventId: event.id, eventType: event.type, attempts: event.attempts }, `dead-letter:${event.id}`);
    }
  });
}

/**
 * Delivers due work at least once. A worker crash after a provider accepted a request but before
 * markDone can redeliver it after the lease; handlers must pass the stable idempotency key on.
 */
export async function drainOutbox(
  options: { limit?: number; leaseMs?: number; handlers?: OutboxHandlers; eventIds?: readonly number[] } = {},
): Promise<{ processed: number; failed: number }> {
  const limit = Math.max(1, Math.min(50, Math.floor(options.limit ?? 50)));
  const leaseMs = Math.max(1_000, options.leaseMs ?? DEFAULT_LEASE_MS);
  const handlers: OutboxHandlers = {
    "system.noop": async () => undefined,
    ...options.handlers,
  };
  let processed = 0;
  let failed = 0;

  while (processed + failed < limit) {
    const batch = await claimOutbox(Math.min(CLAIM_BATCH_SIZE, limit - processed - failed), leaseMs, options.eventIds);
    if (batch.length === 0) break;
    const outcomes = await Promise.all(batch.map(async (event) => {
      const handler = handlers[event.type];
      if (!handler) {
        await markDead(event, "no handler");
        return "failed" as const;
      }
      try {
        await handler(event.payload, { eventId: String(event.id), idempotencyKey: `outbox:${event.id}` });
        return (await markDone(event)) ? "processed" as const : "stale" as const;
      } catch (error) {
        await scheduleRetry(event, error);
        return "failed" as const;
      }
    }));
    processed += outcomes.filter((outcome) => outcome === "processed").length;
    failed += outcomes.filter((outcome) => outcome === "failed").length;
    if (batch.length < CLAIM_BATCH_SIZE) break;
  }

  return { processed, failed };
}
