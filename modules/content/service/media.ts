import { eq } from "drizzle-orm";
import { withService } from "@/db/client";
import { media, type MediaVariantPaths } from "@/db/schema";
import { createStorageAdmin } from "@/lib/supabase/storage-admin";

const MEDIA_BUCKET = "public-media";
const VARIANT_WIDTHS = [480, 960, 1600] as const;

function validDimensions(width: number, height: number) {
  return Number.isInteger(width) && Number.isInteger(height) && width > 0 && height > 0 && width <= 20_000 && height <= 20_000 && width * height <= 100_000_000;
}

export async function createMediaUploadTargets(input: { name: string; alt: string; width: number; height: number }, actorStaffId: string) {
  if (!validDimensions(input.width, input.height)) return { ok: false as const, error: "Kích thước ảnh không hợp lệ." };
  const id = crypto.randomUUID();
  const safeName = input.name.replace(/[\u0000-\u001f\\/]/g, "_").slice(0, 180) || "image";
  const paths: MediaVariantPaths = { "480": `${id}/480.webp`, "960": `${id}/960.webp`, "1600": `${id}/1600.webp` };
  await withService((tx) => tx.insert(media).values({ id, originalName: safeName, alt: input.alt.trim().slice(0, 500), paths, width: input.width, height: input.height, createdBy: actorStaffId }));

  try {
    const storage = createStorageAdmin();
    const targets = await Promise.all(VARIANT_WIDTHS.map(async (width) => {
      const path = paths[String(width) as keyof MediaVariantPaths];
      const { data, error } = await storage.storage.from(MEDIA_BUCKET).createSignedUploadUrl(path);
      if (error || !data) throw new Error("Không tạo được quyền tải ảnh lên kho.");
      return { width, path, token: data.token };
    }));
    return { ok: true as const, mediaId: id, targets };
  } catch {
    await withService((tx) => tx.delete(media).where(eq(media.id, id)));
    return { ok: false as const, error: "Chưa kết nối được kho ảnh. Kiểm tra bucket public-media và khóa Supabase phía máy chủ." };
  }
}

export async function completeMediaUpload(mediaId: string, actorStaffId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(mediaId)) return { ok: false as const, error: "Mã ảnh không hợp lệ." };
  const [asset] = await withService((tx) => tx.select().from(media).where(eq(media.id, mediaId)).limit(1));
  if (!asset || asset.createdBy !== actorStaffId) return { ok: false as const, error: "Không tìm thấy lượt tải ảnh này." };
  const storage = createStorageAdmin();
  if (asset.status === "ready") return { ok: true as const, url: storage.storage.from(MEDIA_BUCKET).getPublicUrl(asset.paths["960"]).data.publicUrl };
  const files = await Promise.all(Object.values(asset.paths).map((path) => storage.storage.from(MEDIA_BUCKET).info(path)));
  if (files.some(({ data, error }) => error || !data || !data.size || data.size > 10 * 1024 * 1024)) {
    return { ok: false as const, error: "Chưa nhận đủ ba ảnh WebP. Thử tải lại ảnh." };
  }
  await withService((tx) => tx.update(media).set({ status: "ready" }).where(eq(media.id, asset.id)));
  return { ok: true as const, url: storage.storage.from(MEDIA_BUCKET).getPublicUrl(asset.paths["960"]).data.publicUrl };
}

export async function abortMediaUpload(mediaId: string, actorStaffId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(mediaId)) return;
  const [asset] = await withService((tx) => tx.select().from(media).where(eq(media.id, mediaId)).limit(1));
  if (!asset || asset.createdBy !== actorStaffId || asset.status === "ready") return;
  const storage = createStorageAdmin();
  await storage.storage.from(MEDIA_BUCKET).remove(Object.values(asset.paths));
  await withService((tx) => tx.delete(media).where(eq(media.id, asset.id)));
}
