import { parseSheetsSyncConfig, type SheetsSyncType } from "../domain/sheets-sync";
import { loadSheetsSyncRecords, queueSheetsReconciliationPage, recordSheetsSyncResult, type SheetsSyncEntity } from "../service/sheets-sync";
import { signSheetsSyncEnvelope } from "./google-sheets-signature";
import type { OutboxContext, OutboxHandlers } from "@/modules/system";

type SheetsSyncPayload = { entityType: SheetsSyncEntity; entityId: string };

function sheetsConfig() {
  return parseSheetsSyncConfig({
    enabled: process.env.SHEETS_SYNC_ENABLED,
    url: process.env.SHEETS_WEBHOOK_URL,
    secret: process.env.SHEETS_WEBHOOK_SECRET,
  });
}

function parsePayload(value: unknown): SheetsSyncPayload {
  if (!value || typeof value !== "object") throw new Error("Invalid Sheets sync payload");
  const record = value as Partial<SheetsSyncPayload>;
  if ((record.entityType !== "booking" && record.entityType !== "session") || typeof record.entityId !== "string" || !/^[0-9a-f-]{36}$/i.test(record.entityId)) {
    throw new Error("Invalid Sheets sync payload");
  }
  return record as SheetsSyncPayload;
}

async function syncToGoogleSheets(payloadValue: unknown, context: OutboxContext) {
  const payload = parsePayload(payloadValue);
  try {
    const config = sheetsConfig();
    if (!config) throw new Error("Google Sheets webhook configuration is missing or invalid");
    const records = await loadSheetsSyncRecords(payload.entityType, payload.entityId);
    const type: SheetsSyncType = payload.entityType === "booking" ? "booking.upsert" : "session.upsert";
    const envelope = signSheetsSyncEnvelope({ version: 1, eventId: context.eventId, type, timestamp: Math.floor(Date.now() / 1000), records }, config.secret);

    const response = await fetch(config.url, {
      method: "POST",
      headers: { "content-type": "application/json", "cache-control": "no-store" },
      body: JSON.stringify(envelope),
      signal: AbortSignal.timeout(10_000),
    });
    const responseText = await response.text();
    if (!response.ok) throw new Error(`Google Sheets webhook returned HTTP ${response.status}`);
    if (responseText.length > 8_000) throw new Error("Google Sheets webhook response exceeded the allowed size");
    let acknowledgement: unknown;
    try { acknowledgement = JSON.parse(responseText); } catch { throw new Error("Google Sheets webhook returned invalid JSON"); }
    if (!acknowledgement || typeof acknowledgement !== "object" || (acknowledgement as { ok?: unknown }).ok !== true) {
      throw new Error("Google Sheets webhook did not acknowledge the sync event");
    }
    await recordSheetsSyncResult({ eventId: context.eventId, ...payload, status: "delivered" });
  } catch (error) {
    await recordSheetsSyncResult({
      eventId: context.eventId,
      ...payload,
      status: "failed",
      error: error instanceof Error ? `${error.name}: ${error.message}` : String(error),
    });
    throw error;
  }
}

function parseReconciliation(value: unknown) {
  if (!value || typeof value !== "object") throw new Error("Invalid Sheets reconciliation payload");
  const payload = value as { day?: unknown; entityType?: unknown; cursor?: unknown };
  if (typeof payload.day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(payload.day)) throw new Error("Invalid Sheets reconciliation date");
  if (payload.entityType !== undefined && payload.entityType !== "booking" && payload.entityType !== "session") throw new Error("Invalid Sheets reconciliation entity");
  if (payload.cursor !== undefined && (typeof payload.cursor !== "string" || !/^[0-9a-f-]{36}$/i.test(payload.cursor))) throw new Error("Invalid Sheets reconciliation cursor");
  return payload as { day: string; entityType?: SheetsSyncEntity; cursor?: string };
}

async function startSheetsReconciliation(value: unknown) {
  const { day } = parseReconciliation(value);
  await queueSheetsReconciliationPage(day, "booking");
  await queueSheetsReconciliationPage(day, "session");
}

async function continueSheetsReconciliation(value: unknown) {
  const payload = parseReconciliation(value);
  if (!payload.entityType) throw new Error("Missing Sheets reconciliation entity");
  await queueSheetsReconciliationPage(payload.day, payload.entityType, payload.cursor);
}

export function getGoogleSheetsOutboxHandlers(): OutboxHandlers {
  return {
    "sheets.sync": syncToGoogleSheets,
    "sheets.reconcile": startSheetsReconciliation,
    "sheets.reconcile.page": continueSheetsReconciliation,
  };
}
