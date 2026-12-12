import { PhotonImage, resize, SamplingFilter } from "@cf-wasm/photon";
import encodeWebp, { init as initWebpEncoder } from "@jsquash/webp/encode";
import webpEncoderWasm from "../../node_modules/@jsquash/webp/codec/enc/webp_enc_simd.wasm";
import { makeWebpVariants } from "./image-processing";

type Env = {
  SUPABASE_URL: string;
  SUPABASE_SERVICE_ROLE_KEY: string;
  MEDIA_PROCESSOR_SECRET: string;
};

type ProcessRequest = {
  mediaId: string;
  originalPath: string;
  paths: { "480": string; "960": string; "1600": string };
};

const SOURCE_BUCKET = "media-uploads";
const OUTPUT_BUCKET = "public-media";
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
let processingImage = false;
let webpEncoderReady: Promise<unknown> | undefined;

function initLossyWebpEncoder() {
  webpEncoderReady ??= (initWebpEncoder as unknown as (wasm: WebAssembly.Module) => Promise<unknown>)(webpEncoderWasm);
  return webpEncoderReady;
}

function isValidBody(value: unknown): value is ProcessRequest {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<ProcessRequest>;
  return Boolean(
    typeof item.mediaId === "string" && UUID_PATTERN.test(item.mediaId) &&
    item.originalPath === `${item.mediaId}/original` &&
    item.paths && item.paths["480"] === `${item.mediaId}/480.webp` &&
    item.paths["960"] === `${item.mediaId}/960.webp` &&
    item.paths["1600"] === `${item.mediaId}/1600.webp`,
  );
}

async function matchesSecret(actual: string | null, expected: string) {
  if (!actual || !expected) return false;
  const encoder = new TextEncoder();
  const [actualHash, expectedHash] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(actual)),
    crypto.subtle.digest("SHA-256", encoder.encode(expected)),
  ]);
  const left = new Uint8Array(actualHash);
  const right = new Uint8Array(expectedHash);
  let mismatch = 0;
  for (let index = 0; index < left.length; index++) mismatch |= left[index] ^ right[index];
  return mismatch === 0;
}

function storageObjectUrl(env: Env, bucket: string, path: string) {
  const base = env.SUPABASE_URL.replace(/\/+$/, "");
  const encodedPath = path.split("/").map(encodeURIComponent).join("/");
  return `${base}/storage/v1/object/${bucket}/${encodedPath}`;
}

function storageHeaders(env: Env) {
  return { apikey: env.SUPABASE_SERVICE_ROLE_KEY, authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` };
}

async function readOriginal(input: ProcessRequest, env: Env) {
  const response = await fetch(storageObjectUrl(env, SOURCE_BUCKET, input.originalPath), { headers: storageHeaders(env), redirect: "manual" });
  const declaredLength = Number(response.headers.get("content-length") ?? 0);
  if (!response.ok || (declaredLength && declaredLength > 10 * 1024 * 1024)) throw new Error("source-unavailable");
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes.byteLength === 0 || bytes.byteLength > 10 * 1024 * 1024) throw new Error("source-unavailable");
  return bytes;
}

async function uploadVariant(env: Env, path: string, bytes: Uint8Array) {
  const body = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(body).set(bytes);
  const response = await fetch(storageObjectUrl(env, OUTPUT_BUCKET, path), {
    method: "POST",
    headers: {
      ...storageHeaders(env),
      "content-type": "image/webp",
      "cache-control": "31536000",
      "x-upsert": "true",
    },
    body,
    redirect: "manual",
  });
  if (!response.ok) throw new Error("output-unavailable");
}

const mediaProcessor = {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname !== "/process") return Response.json({ error: "not-found" }, { status: 404 });
    if (request.method !== "POST") return Response.json({ error: "method-not-allowed" }, { status: 405 });
    if (!await matchesSecret(request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? null, env.MEDIA_PROCESSOR_SECRET)) {
      return Response.json({ error: "unauthorized" }, { status: 401 });
    }
    const declaredBodySize = Number(request.headers.get("content-length") ?? 0);
    if (declaredBodySize > 4_000) return Response.json({ error: "payload-too-large" }, { status: 413 });
    let input: unknown;
    try {
      const text = await request.text();
      if (text.length > 4_000) return Response.json({ error: "payload-too-large" }, { status: 413 });
      input = JSON.parse(text);
    } catch {
      return Response.json({ error: "invalid-json" }, { status: 400 });
    }
    if (!isValidBody(input)) return Response.json({ error: "invalid-request" }, { status: 400 });
    if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) return Response.json({ error: "processor-not-configured" }, { status: 503 });
    if (processingImage) return Response.json({ error: "processor-busy" }, { status: 429, headers: { "cache-control": "no-store", "retry-after": "5" } });

    processingImage = true;
    try {
      const bytes = await readOriginal(input, env);
      const processed = await makeWebpVariants(bytes, {
        decode(source) {
          const image = PhotonImage.new_from_byteslice(source);
          return {
            width: image.get_width(),
            height: image.get_height(),
            async toWebp(width, height) {
              await initLossyWebpEncoder();
              const output = resize(image, width, height, SamplingFilter.Lanczos3);
              try {
                const pixels = output.get_raw_pixels();
                const data = new Uint8ClampedArray(pixels.buffer, pixels.byteOffset, pixels.byteLength);
                const result = await encodeWebp({ data, width, height } as ImageData, { quality: 78, method: 4 });
                return new Uint8Array(result);
              } finally { output.free(); }
            },
            free: () => image.free(),
          };
        },
      }, async (variant) => uploadVariant(env, input.paths[String(variant.width) as keyof ProcessRequest["paths"]], variant.bytes));
      return Response.json({ width: processed.width, height: processed.height }, { headers: { "cache-control": "no-store" } });
    } catch (error) {
      console.error("media-processing-failed", error instanceof Error ? { name: error.name, message: error.message } : { name: "UnknownError" });
      if (error instanceof Error && error.message === "unsupported-image") {
        return Response.json({ error: "unsupported-image" }, { status: 422, headers: { "cache-control": "no-store" } });
      }
      return Response.json({ error: "processing-failed" }, { status: 502, headers: { "cache-control": "no-store" } });
    } finally {
      processingImage = false;
    }
  },
};

export default mediaProcessor;
