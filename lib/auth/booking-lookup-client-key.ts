import { createHash } from "node:crypto";
import { headers } from "next/headers";

export async function getBookingLookupClientKey() {
  const requestHeaders = await headers();
  const ip = requestHeaders.get("cf-connecting-ip") ?? requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  return createHash("sha256").update(`booking-lookup:${ip}`).digest("hex");
}

export async function getBookingSubmitClientKey() {
  const requestHeaders = await headers();
  const ip = requestHeaders.get("cf-connecting-ip") ?? requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  return createHash("sha256").update(`booking-submit:${ip}`).digest("hex");
}
