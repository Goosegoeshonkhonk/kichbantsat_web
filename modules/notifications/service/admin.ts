import { asc, desc, eq } from "drizzle-orm";
import { withService } from "@/db/client";
import { auditLog, automations, notificationsLog } from "@/db/schema";
import { createEsmsChannel } from "../integrations/esms";
import { createTelegramChannel } from "../integrations/telegram";

export async function getAdminNotifications() {
  return withService(async (tx) => {
    const [items, logs] = await Promise.all([
      tx.select().from(automations).orderBy(asc(automations.group), asc(automations.key)),
      tx.select({ automationKey: notificationsLog.automationKey, channel: notificationsLog.channel, status: notificationsLog.status, providerStatus: notificationsLog.providerStatus, targetType: notificationsLog.targetType, targetId: notificationsLog.targetId, attempts: notificationsLog.attempts, lastError: notificationsLog.lastError, sentAt: notificationsLog.sentAt, createdAt: notificationsLog.createdAt })
        .from(notificationsLog).orderBy(desc(notificationsLog.createdAt)).limit(30),
    ]);
    return { automations: items, logs };
  });
}

export function getNotificationChannelStatus() {
  return [createEsmsChannel(), createTelegramChannel()].map((channel) => ({ key: channel.key, configured: channel.isConfigured() }));
}

export async function setAutomationEnabled(key: string, enabled: boolean, actorStaffId: string) {
  return withService(async (tx) => {
    if (enabled) {
      const [automation] = await tx.select({ channelPriority: automations.channelPriority }).from(automations).where(eq(automations.key, key));
      const configured = getNotificationChannelStatus().some((channel) => automation?.channelPriority.includes(channel.key) && channel.configured);
      if (!configured) return false;
    }
    const rows = await tx.update(automations).set({ enabled, updatedAt: new Date(), updatedBy: actorStaffId })
      .where(eq(automations.key, key)).returning({ key: automations.key });
    if (!rows[0]) return false;
    await tx.insert(auditLog).values({ actorStaffId, source: "portal", tableName: "automations", rowId: key, action: enabled ? "enable" : "disable", after: { enabled } });
    return true;
  });
}

export async function updateAutomationTemplate(key: string, template: string, actorStaffId: string) {
  const next = template.trim();
  const supportedKeys = new Set(["code", "name", "playerCount", "startAt", "location", "city", "scenario", "status"]);
  const placeholders = [...next.matchAll(/\{\{([^}]+)\}\}/g)].map((match) => match[1]);
  if (next.length < 5 || next.length > 1500 || placeholders.some((placeholder) => !supportedKeys.has(placeholder))) return false;
  return withService(async (tx) => {
    const [before] = await tx.select({ template: automations.template }).from(automations).where(eq(automations.key, key));
    if (!before) return false;
    await tx.update(automations).set({ template: next, updatedAt: new Date(), updatedBy: actorStaffId }).where(eq(automations.key, key));
    await tx.insert(auditLog).values({ actorStaffId, source: "portal", tableName: "automations", rowId: key, action: "update_template", before: { template: before.template }, after: { template: next } });
    return true;
  });
}
