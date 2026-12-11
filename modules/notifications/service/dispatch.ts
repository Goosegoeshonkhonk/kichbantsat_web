import { createHash } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import { withService } from "@/db/client";
import { automations, bookings, locations, notificationsLog, scenarios, sessions, slots } from "@/db/schema";
import { createEsmsChannel } from "../integrations/esms";
import { createTelegramChannel } from "../integrations/telegram";
import type { OutboxContext, OutboxHandlers } from "@/modules/system";
import { renderTemplate, type ChannelKey, type MessageChannel } from "../domain/channel";

type NotificationPayload = { automationKey: string; targetType: "booking" | "slot" | "staff"; targetId: string };
const channels: MessageChannel[] = [createEsmsChannel(), createTelegramChannel()];

function stableProviderKey(key: string) {
  return `kbs-${createHash("sha256").update(key).digest("hex").slice(0, 40)}`;
}

async function targetContext(payload: NotificationPayload) {
  return withService(async (tx) => {
    if (payload.targetType === "booking") {
      const [row] = await tx.select({ id: bookings.id, code: bookings.code, name: bookings.name, phone: bookings.phone, playerCount: bookings.playerCount, status: bookings.status, startAt: slots.startAt, locationName: locations.name, city: locations.city, scenarioName: scenarios.name })
        .from(bookings).innerJoin(slots, eq(slots.id, bookings.slotId)).innerJoin(locations, eq(locations.id, slots.locationId)).innerJoin(scenarios, eq(scenarios.id, bookings.scenarioId)).where(eq(bookings.id, payload.targetId));
      if (!row) return null;
      return { row, values: { ...row, scenario: row.scenarioName, location: row.locationName, startAt: new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" }).format(row.startAt) }, smsTo: row.phone, telegramTo: process.env.TELEGRAM_OPERATIONS_CHAT_ID };
    }
    if (payload.targetType === "slot") {
      const [row] = await tx.select({ id: slots.id, startAt: slots.startAt, seatsHeld: slots.seatsHeld, locationName: locations.name, city: locations.city, scenarioName: scenarios.name, code: sessions.code })
        .from(slots).innerJoin(locations, eq(locations.id, slots.locationId)).leftJoin(scenarios, eq(scenarios.id, slots.scenarioId)).leftJoin(sessions, eq(sessions.slotId, slots.id)).where(eq(slots.id, payload.targetId));
      if (!row) return null;
      return { row, values: { code: row.code ?? `CA-${row.id.slice(0, 8)}`, scenario: row.scenarioName ?? "Chưa chốt hồ sơ", location: `${row.locationName}, ${row.city}`, startAt: new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" }).format(row.startAt), playerCount: row.seatsHeld }, smsTo: undefined, telegramTo: process.env.TELEGRAM_OPERATIONS_CHAT_ID };
    }
    return null;
  });
}

async function saveLog(input: { payload: NotificationPayload; eventId: string; channel: ChannelKey; status: "sent" | "failed" | "skipped"; providerMessageId?: string; error?: string }) {
  await withService(async (tx) => {
    await tx.insert(notificationsLog).values({
      automationKey: input.payload.automationKey, targetType: input.payload.targetType, targetId: input.payload.targetId,
      eventId: input.eventId, channel: input.channel, status: input.status, attempts: input.status === "skipped" ? 0 : 1,
      providerMessageId: input.providerMessageId ?? null, lastError: input.error?.slice(0, 500) ?? null,
      sentAt: input.status === "sent" ? new Date() : null,
    }).onConflictDoUpdate({
      target: [notificationsLog.automationKey, notificationsLog.targetType, notificationsLog.targetId, notificationsLog.eventId, notificationsLog.channel],
      set: {
        status: input.status,
        attempts: sql`${notificationsLog.attempts} + ${input.status === "skipped" ? 0 : 1}`,
        providerMessageId: input.providerMessageId ?? null,
        lastError: input.error?.slice(0, 500) ?? null,
        sentAt: input.status === "sent" ? new Date() : null,
      },
    });
  });
}

async function dispatch(payload: NotificationPayload, context: OutboxContext) {
  const automation = await withService(async (tx) => {
    const [row] = await tx.select().from(automations).where(eq(automations.key, payload.automationKey));
    return row ?? null;
  });
  if (!automation) throw new Error(`Unknown automation ${payload.automationKey}`);
  const preferred = automation.channelPriority.filter((key): key is ChannelKey => key === "sms" || key === "telegram");
  if (!automation.enabled || preferred.length === 0) {
    for (const channel of preferred) await saveLog({ payload, eventId: context.eventId, channel, status: "skipped", error: automation.enabled ? "No supported channel" : "Automation is disabled" });
    return;
  }
  const target = await targetContext(payload);
  if (!target) {
    for (const channel of preferred) await saveLog({ payload, eventId: context.eventId, channel, status: "skipped", error: "Target not found" });
    return;
  }
  const text = renderTemplate(automation.template, target.values as Record<string, string | number>);
  const errors: string[] = [];
  for (const key of preferred) {
    const channel = channels.find((candidate) => candidate.key === key);
    const recipient = key === "sms" ? target.smsTo : target.telegramTo;
    if (!channel?.isConfigured() || !recipient) {
      await saveLog({ payload, eventId: context.eventId, channel: key, status: "skipped", error: "Channel or recipient is not configured" });
      continue;
    }
    const previous = await withService(async (tx) => {
      const [row] = await tx.select({ status: notificationsLog.status }).from(notificationsLog).where(and(
        eq(notificationsLog.automationKey, payload.automationKey), eq(notificationsLog.targetType, payload.targetType),
        eq(notificationsLog.targetId, payload.targetId), eq(notificationsLog.eventId, context.eventId), eq(notificationsLog.channel, key),
      ));
      return row?.status;
    });
    if (previous === "sent") return;
    try {
      const result = await channel.send({ to: recipient, text, idempotencyKey: stableProviderKey(context.idempotencyKey) });
      await saveLog({ payload, eventId: context.eventId, channel: key, status: "sent", providerMessageId: result.providerMessageId });
      return;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      errors.push(`${key}: ${message}`);
      await saveLog({ payload, eventId: context.eventId, channel: key, status: "failed", error: message });
    }
  }
  if (errors.length) throw new Error(errors.join("; "));
}

export function getNotificationOutboxHandlers(): OutboxHandlers {
  return { "notification.dispatch": async (payload, context) => {
    if (!payload || typeof payload !== "object") throw new Error("Invalid notification payload");
    const record = payload as Partial<NotificationPayload>;
    if (typeof record.automationKey !== "string" || !["booking", "slot", "staff"].includes(String(record.targetType)) || typeof record.targetId !== "string") throw new Error("Invalid notification payload");
    await dispatch(record as NotificationPayload, context);
  } };
}
