import { describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";
import { PhotonImage, resize, SamplingFilter } from "@cf-wasm/photon/node";
import encodeWebp, { init as initWebpEncoder } from "@jsquash/webp/encode";
import { detectSupportedImageFormat, validImageDimensions } from "@/modules/content";
import { readImageDimensions } from "@/modules/content/domain/image-format";
import { makeWebpVariants } from "@/workers/media-processor/image-processing";

const writeText = (bytes: Uint8Array, offset: number, text: string) => [...text].forEach((char, index) => { bytes[offset + index] = char.charCodeAt(0); });
const write32be = (bytes: Uint8Array, offset: number, value: number) => { bytes[offset] = value >>> 24; bytes[offset + 1] = value >>> 16; bytes[offset + 2] = value >>> 8; bytes[offset + 3] = value; };
const write32le = (bytes: Uint8Array, offset: number, value: number) => { bytes[offset] = value; bytes[offset + 1] = value >>> 8; bytes[offset + 2] = value >>> 16; bytes[offset + 3] = value >>> 24; };
const pngHeader = (width: number, height: number) => {
  const bytes = new Uint8Array(24);
  bytes.set([137, 80, 78, 71, 13, 10, 26, 10]); write32be(bytes, 8, 13); writeText(bytes, 12, "IHDR"); write32be(bytes, 16, width); write32be(bytes, 20, height);
  return bytes;
};
const webpChunk = (type: string, payload: Uint8Array) => {
  const padding = payload.length & 1; const bytes = new Uint8Array(20 + payload.length + padding);
  writeText(bytes, 0, "RIFF"); write32le(bytes, 4, bytes.length - 8); writeText(bytes, 8, "WEBP"); writeText(bytes, 12, type); write32le(bytes, 16, payload.length); bytes.set(payload, 20);
  return bytes;
};
const webpExtended = (width: number, height: number) => {
  const payload = new Uint8Array(10); const w = width - 1; const h = height - 1;
  payload[4] = w; payload[5] = w >>> 8; payload[6] = w >>> 16; payload[7] = h; payload[8] = h >>> 8; payload[9] = h >>> 16;
  return webpChunk("VP8X", payload);
};
const webpLossless = (width: number, height: number) => {
  const w = width - 1; const h = height - 1;
  return webpChunk("VP8L", Uint8Array.from([0x2f, w & 255, ((w >>> 8) & 63) | ((h & 3) << 6), (h >>> 2) & 255, (h >>> 10) & 15]));
};
const webpLossy = (width: number, height: number) => {
  const payload = new Uint8Array(10); payload.set([0, 0, 0, 0x9d, 0x01, 0x2a]); payload[6] = width; payload[7] = width >>> 8; payload[8] = height; payload[9] = height >>> 8;
  return webpChunk("VP8 ", payload);
};
const jpegHeader = (width: number, height: number) => Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0, 4, 0, 0, 0xff, 0xc0, 0, 8, 8, height >>> 8, height, width >>> 8, width, 1]);

describe("server image validation", () => {
  it("accepts only supported file signatures", () => {
    expect(detectSupportedImageFormat(Uint8Array.from([0xff, 0xd8, 0xff, 0x00]))).toBe("jpeg");
    expect(detectSupportedImageFormat(Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe("png");
    expect(detectSupportedImageFormat(Uint8Array.from([0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50]))).toBe("webp");
    expect(detectSupportedImageFormat(Uint8Array.from([0x47, 0x49, 0x46, 0x38, 0x39, 0x61]))).toBeNull();
    expect(detectSupportedImageFormat(new Uint8Array())).toBeNull();
  });

  it("limits decoded image dimensions and total pixels", () => {
    expect(validImageDimensions(4_000, 4_000)).toBe(true);
    expect(validImageDimensions(4_001, 4_000)).toBe(false);
    expect(validImageDimensions(20_001, 1)).toBe(false);
    expect(validImageDimensions(10_001, 10_000)).toBe(false);
    expect(validImageDimensions(1.5, 10)).toBe(false);
  });

  it("reads dimensions from PNG, JPEG, and all WebP headers before decoding", () => {
    expect(readImageDimensions(pngHeader(1280, 720))).toEqual({ width: 1280, height: 720 });
    expect(readImageDimensions(jpegHeader(640, 480))).toEqual({ width: 640, height: 480 });
    expect(readImageDimensions(webpExtended(800, 450))).toEqual({ width: 800, height: 450 });
    expect(readImageDimensions(webpLossless(500, 250))).toEqual({ width: 500, height: 250 });
    expect(readImageDimensions(webpLossy(640, 480))).toEqual({ width: 640, height: 480 });
    expect(readImageDimensions(new Uint8Array([0xff, 0xd8, 0xff]))).toBeNull();
  });

  it("rejects a compressed oversized image before the decoder allocates pixels", async () => {
    let decoded = false;
    await expect(makeWebpVariants(webpExtended(20_000, 12_000), {
      decode() { decoded = true; throw new Error("decoder should not run"); },
    })).rejects.toThrow("unsupported-image");
    expect(decoded).toBe(false);
    expect(validImageDimensions(20_000, 12_000)).toBe(false);
  });

  it("decodes a real image and makes WebP sizes on the server", async () => {
    const wasmBytes = await readFile(new URL("../../node_modules/@jsquash/webp/codec/enc/webp_enc_simd.wasm", import.meta.url));
    const wasm = await WebAssembly.compile(wasmBytes);
    await (initWebpEncoder as unknown as (module: WebAssembly.Module) => Promise<unknown>)(wasm);
    const source = new Uint8Array(await readFile(new URL("../../public/illustrations/story-archive.webp", import.meta.url)));
    const result = await makeWebpVariants(source, {
      decode(bytes) {
        const image = PhotonImage.new_from_byteslice(bytes);
        return {
          width: image.get_width(), height: image.get_height(),
          async toWebp(width, height) {
            const output = resize(image, width, height, SamplingFilter.Lanczos3);
            try {
              const pixels = output.get_raw_pixels();
              const data = new Uint8ClampedArray(pixels.buffer, pixels.byteOffset, pixels.byteLength);
              return new Uint8Array(await encodeWebp({ data, width, height } as ImageData, { quality: 78, method: 4 }));
            } finally { output.free(); }
          },
          free: () => image.free(),
        };
      },
    });

    expect(result.width).toBe(1536);
    expect(result.height).toBe(1024);
    expect(result.variants.map((variant) => variant.width)).toEqual([480, 960, 1600]);
    for (const variant of result.variants) expect(detectSupportedImageFormat(variant.bytes)).toBe("webp");
  });
});
