import { NextResponse } from "next/server";
import { applySheetBookingEdits, parseSheetsSyncConfig, verifySheetsSyncEnvelope, type SheetBookingEdit } from "@/modules/exports";

const NO_STORE = { "Cache-Control": "no-store" };
const MAX_BODY_BYTES = 500_000;
const UUID = /^[0-9a-f-]{36}$/i;

export async function POST(request: Request) {
  const config = parseSheetsSyncConfig({
    enabled: process.env.SHEETS_SYNC_ENABLED,
    url: process.env.SHEETS_WEBHOOK_URL,
    secret: process.env.SHEETS_WEBHOOK_SECRET,
  });
  if (!config) return NextResponse.json({ error: "Sheets sync is not configured" }, { status: 503, headers: NO_STORE });

  const declaredSize = Number(request.headers.get("content-length") ?? 0);
  if (declaredSize > MAX_BODY_BYTES) return NextResponse.json({ error: "Payload too large" }, { status: 413, headers: NO_STORE });
  const raw = await request.text();
  if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Payload too large" }, { status: 413, headers: NO_STORE });
  }

  let envelope: unknown;
  try { envelope = JSON.parse(raw); } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400, headers: NO_STORE });
  }
  if (!verifySheetsSyncEnvelope(envelope, config.secret)) {
    return NextResponse.json({ error: "Invalid signature or stale request" }, { status: 401, headers: NO_STORE });
  }
  if (envelope.type !== "booking.sheet-edit" || envelope.records.length > 100) {
    return NextResponse.json({ error: "Unsupported Sheets event" }, { status: 400, headers: NO_STORE });
  }

  const edits: SheetBookingEdit[] = [];
  const seen = new Set<string>();
  for (const record of envelope.records) {
    const values = record.values as Record<string, unknown>;
    const keys = Object.keys(values);
    if (
      record.sheet !== "Bookings" || !UUID.test(record.key) || seen.has(record.key) || !keys.length ||
      keys.some((key) => key !== "internal_note" && key !== "customer_phone") ||
      ("internal_note" in values && (typeof values.internal_note !== "string" || values.internal_note.length > 2000 || values.internal_note.includes("\0"))) ||
      ("customer_phone" in values && typeof values.customer_phone !== "string")
    ) return NextResponse.json({ error: "Invalid booking edit" }, { status: 400, headers: NO_STORE });
    seen.add(record.key);
    edits.push({ sheet: "Bookings", key: record.key, values: values as SheetBookingEdit["values"] });
  }

  try {
    const records = await applySheetBookingEdits(envelope.eventId, edits);
    return NextResponse.json({ ok: true, eventId: envelope.eventId, records }, { headers: NO_STORE });
  } catch (error) {
    console.error("Sheets webhook failed", { name: error instanceof Error ? error.name : "UnknownError" });
    return NextResponse.json({ error: "Could not save Sheets edits" }, { status: 500, headers: NO_STORE });
  }
}
