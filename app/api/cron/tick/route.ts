import { NextResponse } from "next/server";
import { authorizeCronRequest } from "@/lib/auth/cron-secret";
import { drainOutbox, touchHeartbeat } from "@/modules/system";
import { generateUpcomingSlots, pruneBookingLookupLimits } from "@/modules/booking";
import { getNotificationOutboxHandlers, scheduleDueNotifications } from "@/modules/notifications";
import { enqueueNightlySheetsReconciliation, getGoogleSheetsOutboxHandlers } from "@/modules/exports";

const NO_STORE = { "Cache-Control": "no-store" };

export async function POST(request: Request) {
  const authorization = authorizeCronRequest(request);
  if (authorization === "unconfigured") return NextResponse.json({ error: "Cron is not configured" }, { status: 503, headers: NO_STORE });
  if (authorization === "unauthorized") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: NO_STORE });
  }

  try {
    await touchHeartbeat("cron.tick");
    const generatedSlots = await generateUpcomingSlots();
    await pruneBookingLookupLimits();
    const queuedNotifications = await scheduleDueNotifications();
    await enqueueNightlySheetsReconciliation();
    const result = await drainOutbox({
      limit: 50,
      handlers: { ...getNotificationOutboxHandlers(), ...getGoogleSheetsOutboxHandlers() },
    });
    return NextResponse.json({ ...result, generatedSlots, queuedNotifications }, { headers: NO_STORE });
  } catch (error) {
    console.error("Cron tick failed", { name: error instanceof Error ? error.name : "UnknownError" });
    return NextResponse.json({ error: "Cron tick failed" }, { status: 500, headers: NO_STORE });
  }
}
