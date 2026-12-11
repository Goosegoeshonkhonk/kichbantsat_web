import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { authorizeCronRequest } from "@/lib/auth/cron-secret";

const NO_STORE = { "Cache-Control": "no-store" };

export async function POST(request: Request) {
  const authorization = authorizeCronRequest(request);
  if (authorization === "unconfigured") return NextResponse.json({ error: "Revalidation is not configured" }, { status: 503, headers: NO_STORE });
  if (authorization === "unauthorized") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: NO_STORE });
  }

  revalidateTag("content", { expire: 0 });
  return NextResponse.json({ ok: true }, { headers: NO_STORE });
}
