import type { MediaVariantPaths } from "@/db/schema";

const MAX_PROCESSOR_RESPONSE_BYTES = 4_000;

export async function processOriginalWithWorker(input: { mediaId: string; originalPath: string; paths: MediaVariantPaths }) {
  const baseUrl = process.env.MEDIA_PROCESSOR_URL;
  const secret = process.env.MEDIA_PROCESSOR_SECRET;
  if (!baseUrl || !secret) throw new Error("media-processor-not-configured");
  const url = new URL("/process", baseUrl);
  if (url.protocol !== "https:" && url.hostname !== "localhost" && url.hostname !== "127.0.0.1") throw new Error("media-processor-invalid-url");

  const response = await fetch(url, {
    method: "POST",
    headers: { authorization: `Bearer ${secret}`, "content-type": "application/json" },
    body: JSON.stringify(input),
    cache: "no-store",
  });
  if (response.status === 422) throw new Error("unsupported-image");
  if (!response.ok) throw new Error("media-processing-failed");
  const length = Number(response.headers.get("content-length") ?? 0);
  if (length > MAX_PROCESSOR_RESPONSE_BYTES) throw new Error("invalid-media-processor-response");
  const payload = await response.json() as { width?: unknown; height?: unknown };
  if (!Number.isInteger(payload.width) || !Number.isInteger(payload.height) || Number(payload.width) < 1 || Number(payload.height) < 1) {
    throw new Error("invalid-media-processor-response");
  }
  return { width: Number(payload.width), height: Number(payload.height) };
}
