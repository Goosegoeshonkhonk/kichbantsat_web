export type SupportedImageFormat = "jpeg" | "png" | "webp";
export const MAX_ORIGINAL_BYTES = 10 * 1024 * 1024;
export const MAX_IMAGE_PIXELS = 16_000_000;

export function detectSupportedImageFormat(bytes: Uint8Array): SupportedImageFormat | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpeg";
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 && bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a) return "png";
  if (bytes.length >= 12 && String.fromCharCode(...bytes.subarray(0, 4)) === "RIFF" && String.fromCharCode(...bytes.subarray(8, 12)) === "WEBP") return "webp";
  return null;
}

export type ImageDimensions = { width: number; height: number };

function readUint16(bytes: Uint8Array, offset: number, littleEndian = false) {
  if (offset < 0 || offset + 2 > bytes.length) return null;
  return littleEndian ? bytes[offset] | (bytes[offset + 1] << 8) : (bytes[offset] << 8) | bytes[offset + 1];
}

function readUint24LE(bytes: Uint8Array, offset: number) {
  if (offset < 0 || offset + 3 > bytes.length) return null;
  return bytes[offset] | (bytes[offset + 1] << 8) | (bytes[offset + 2] << 16);
}

function readUint32(bytes: Uint8Array, offset: number, littleEndian = false) {
  if (offset < 0 || offset + 4 > bytes.length) return null;
  const value = littleEndian
    ? bytes[offset] | (bytes[offset + 1] << 8) | (bytes[offset + 2] << 16) | (bytes[offset + 3] << 24)
    : (bytes[offset] << 24) | (bytes[offset + 1] << 16) | (bytes[offset + 2] << 8) | bytes[offset + 3];
  return value >>> 0;
}

function asciiAt(bytes: Uint8Array, offset: number, expected: string) {
  if (offset < 0 || offset + expected.length > bytes.length) return false;
  for (let index = 0; index < expected.length; index++) {
    if (bytes[offset + index] !== expected.charCodeAt(index)) return false;
  }
  return true;
}

function readPngDimensions(bytes: Uint8Array): ImageDimensions | null {
  if (bytes.length < 24 || readUint32(bytes, 8) !== 13 || !asciiAt(bytes, 12, "IHDR")) return null;
  const width = readUint32(bytes, 16);
  const height = readUint32(bytes, 20);
  return width && height ? { width, height } : null;
}

function readWebpDimensions(bytes: Uint8Array): ImageDimensions | null {
  if (bytes.length < 20 || !asciiAt(bytes, 0, "RIFF") || !asciiAt(bytes, 8, "WEBP")) return null;
  const riffSize = readUint32(bytes, 4, true);
  const riffEnd = riffSize === null ? 0 : riffSize + 8;
  if (riffEnd < 20 || riffEnd > bytes.length) return null;

  for (let offset = 12; offset + 8 <= riffEnd;) {
    const chunkSize = readUint32(bytes, offset + 4, true);
    if (chunkSize === null) return null;
    const data = offset + 8;
    const end = data + chunkSize;
    const next = end + (chunkSize & 1);
    if (end > riffEnd || next > riffEnd) return null;

    if (asciiAt(bytes, offset, "VP8X")) {
      if (chunkSize < 10) return null;
      const widthMinusOne = readUint24LE(bytes, data + 4);
      const heightMinusOne = readUint24LE(bytes, data + 7);
      return widthMinusOne === null || heightMinusOne === null
        ? null
        : { width: widthMinusOne + 1, height: heightMinusOne + 1 };
    }

    if (asciiAt(bytes, offset, "VP8L")) {
      if (chunkSize < 5 || bytes[data] !== 0x2f) return null;
      const b1 = bytes[data + 2];
      const width = 1 + bytes[data + 1] + ((b1 & 0x3f) << 8);
      const height = 1 + (b1 >>> 6) + (bytes[data + 3] << 2) + ((bytes[data + 4] & 0x0f) << 10);
      return { width, height };
    }

    if (asciiAt(bytes, offset, "VP8 ")) {
      if (chunkSize < 10 || bytes[data + 3] !== 0x9d || bytes[data + 4] !== 0x01 || bytes[data + 5] !== 0x2a) return null;
      const width = (readUint16(bytes, data + 6, true) ?? 0) & 0x3fff;
      const height = (readUint16(bytes, data + 8, true) ?? 0) & 0x3fff;
      return width && height ? { width, height } : null;
    }

    offset = next;
  }
  return null;
}

function isJpegStartOfFrame(marker: number) {
  return (marker >= 0xc0 && marker <= 0xc3) || (marker >= 0xc5 && marker <= 0xc7) ||
    (marker >= 0xc9 && marker <= 0xcb) || (marker >= 0xcd && marker <= 0xcf);
}

function readJpegDimensions(bytes: Uint8Array): ImageDimensions | null {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  let offset = 2;

  while (offset < bytes.length) {
    if (bytes[offset] !== 0xff) return null;
    while (bytes[offset] === 0xff) offset++;
    if (offset >= bytes.length) return null;
    const marker = bytes[offset++];
    if (marker === 0x00 || marker === 0xd9 || marker === 0xda) return null;
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;

    const segmentLength = readUint16(bytes, offset);
    if (segmentLength === null || segmentLength < 2 || offset + segmentLength > bytes.length) return null;
    if (isJpegStartOfFrame(marker)) {
      if (segmentLength < 8) return null;
      const height = readUint16(bytes, offset + 3);
      const width = readUint16(bytes, offset + 5);
      return width && height ? { width, height } : null;
    }
    offset += segmentLength;
  }
  return null;
}

/** Reads dimensions from image headers before decoding pixel data. */
export function readImageDimensions(bytes: Uint8Array): ImageDimensions | null {
  switch (detectSupportedImageFormat(bytes)) {
    case "jpeg": return readJpegDimensions(bytes);
    case "png": return readPngDimensions(bytes);
    case "webp": return readWebpDimensions(bytes);
    default: return null;
  }
}

export function validImageDimensions(width: number, height: number) {
  return Number.isInteger(width) && Number.isInteger(height) && width > 0 && height > 0 && width <= 20_000 && height <= 20_000 && width * height <= MAX_IMAGE_PIXELS;
}
