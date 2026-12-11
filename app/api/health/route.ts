import { connection, NextResponse } from "next/server";
import { getHeartbeat } from "@/modules/system";

const NO_STORE = { "Cache-Control": "no-store" };

/**
 * Uptime check (spec 6.5): BetterStack pings this; 503 when the database cannot be reached.
 * connection() makes it run per request (Next 16 + cacheComponents does not allow `dynamic`).
 */
export async function GET() {
  await connection();
  const version = process.env.GIT_SHA ?? "dev";
  try {
    const cronAt = await getHeartbeat("cron.tick");
    return NextResponse.json({ ok: true, db: "ok", cronAt: cronAt?.toISOString() ?? null, version }, { headers: NO_STORE });
  } catch (error) {
    console.error("Database health check failed", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
    return NextResponse.json({ ok: false, db: "error", version }, { status: 503, headers: NO_STORE });
  }
}
