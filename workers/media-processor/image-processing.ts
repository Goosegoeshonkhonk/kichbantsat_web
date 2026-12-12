import { detectSupportedImageFormat, MAX_ORIGINAL_BYTES, readImageDimensions, validImageDimensions } from "../../modules/content/domain/image-format";

export const VARIANT_WIDTHS = [480, 960, 1600] as const;

export type DecodedImage = {
  width: number;
  height: number;
  toWebp(width: number, height: number): Uint8Array | Promise<Uint8Array>;
  free(): void;
};

export type ImageEngine = { decode(bytes: Uint8Array): DecodedImage };
export type ImageVariant = { width: number; height: number; bytes: Uint8Array };
export type ImageVariantHandler = (variant: ImageVariant) => Promise<void> | void;

export async function makeWebpVariants(bytes: Uint8Array, engine: ImageEngine, handleVariant?: ImageVariantHandler) {
  if (bytes.byteLength === 0 || bytes.byteLength > MAX_ORIGINAL_BYTES || !detectSupportedImageFormat(bytes)) throw new Error("unsupported-image");
  const dimensions = readImageDimensions(bytes);
  if (!dimensions || !validImageDimensions(dimensions.width, dimensions.height)) throw new Error("unsupported-image");

  let image: DecodedImage;
  try {
    image = engine.decode(bytes);
  } catch {
    throw new Error("unsupported-image");
  }
  try {
    if (!validImageDimensions(image.width, image.height)) throw new Error("unsupported-image");
    const variants: ImageVariant[] = [];
    for (const width of VARIANT_WIDTHS) {
      const ratio = Math.min(1, width / image.width);
      const height = Math.max(1, Math.round(image.height * ratio));
      const output = await image.toWebp(Math.max(1, Math.round(image.width * ratio)), height);
      if (detectSupportedImageFormat(output) !== "webp") throw new Error("image-encode-failed");
      const variant = { width, height, bytes: output };
      if (handleVariant) await handleVariant(variant);
      else variants.push(variant);
    }
    return { width: image.width, height: image.height, variants };
  } finally {
    image.free();
  }
}
