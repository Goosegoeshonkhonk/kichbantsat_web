import { eq } from "drizzle-orm";
import { withService } from "@/db/client";
import { media, type MediaVariantPaths } from "@/db/schema";
import { createStorageAdmin } from "@/lib/supabase/storage-admin";
import { MAX_ORIGINAL_BYTES } from "../domain/image-format";
import { processOriginalWithWorker } from "./process-image";

const SOURCE_BUCKET = "media-uploads";
const MEDIA_BUCKET = "public-media";

export async function createMediaUploadTargets(input: { name: string; alt: string }, actorStaffId: string) {
  if (!input || typeof input.name !== "string" || typeof input.alt !== "string" || input.name.length > 1024 || input.alt.length > 500) {
    return { ok: false as const, error: "Thông tin tệp ảnh không hợp lệ." };
  }
  const id = crypto.randomUUID();
  const safeName = input.name.replace(/[\u0000-\u001f\\/]/g, "_").slice(0, 180) || "image";
  const originalPath = `${id}/original`;
  const paths: MediaVariantPaths = { "480": `${id}/480.webp`, "960": `${id}/960.webp`, "1600": `${id}/1600.webp` };
  await withService((tx) => tx.insert(media).values({ id, originalName: safeName, alt: input.alt.trim().slice(0, 500), paths, originalPath, width: 1, height: 1, createdBy: actorStaffId }));

  try {
    const storage = createStorageAdmin();
    const { data, error } = await storage.storage.from(SOURCE_BUCKET).createSignedUploadUrl(originalPath);
    if (error || !data) throw new Error("Could not create signed upload URL.");
    return { ok: true as const, mediaId: id, target: { path: originalPath, token: data.token } };
  } catch {
    await withService((tx) => tx.delete(media).where(eq(media.id, id)));
    return { ok: false as const, error: "Chưa kết nối được kho ảnh riêng. Kiểm tra bucket media-uploads và cấu hình Supabase phía máy chủ." };
  }
}

export async function completeMediaUpload(mediaId: string, actorStaffId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(mediaId)) return { ok: false as const, error: "Mã ảnh không hợp lệ." };
  const [asset] = await withService((tx) => tx.select().from(media).where(eq(media.id, mediaId)).limit(1));
  if (!asset || asset.createdBy !== actorStaffId || !asset.originalPath) return { ok: false as const, error: "Không tìm thấy lượt tải ảnh này." };
  const storage = createStorageAdmin();
  const sourceStore = storage.storage.from(SOURCE_BUCKET);
  if (asset.status === "ready") {
    const { error } = await sourceStore.remove([asset.originalPath]);
    if (error) return { ok: false as const, error: "Ảnh đã xử lý nhưng chưa xoá được bản gốc. Hãy thử lại thao tác." };
    return { ok: true as const, url: storage.storage.from(MEDIA_BUCKET).getPublicUrl(asset.paths["960"]).data.publicUrl };
  }

  const { data: sourceInfo, error: infoError } = await sourceStore.info(asset.originalPath);
  if (infoError || !sourceInfo?.size || sourceInfo.size > MAX_ORIGINAL_BYTES) {
    return { ok: false as const, error: "Ảnh gốc thiếu hoặc vượt giới hạn 10 MB." };
  }
  try {
    if (asset.status === "uploading") {
      await withService((tx) => tx.update(media).set({ status: "uploaded" }).where(eq(media.id, asset.id)));
    }
    const paths = asset.paths as MediaVariantPaths;
    const processed = await processOriginalWithWorker({ mediaId: asset.id, originalPath: asset.originalPath, paths });
    await withService((tx) => tx.update(media).set({ status: "ready", width: processed.width, height: processed.height }).where(eq(media.id, asset.id)));
    const { error: removeError } = await sourceStore.remove([asset.originalPath]);
    if (removeError) return { ok: false as const, error: "Ảnh đã xử lý nhưng chưa xoá được bản gốc. Hãy thử lại thao tác." };
    return { ok: true as const, url: storage.storage.from(MEDIA_BUCKET).getPublicUrl(paths["960"]).data.publicUrl };
  } catch (error) {
    const invalidInput = error instanceof Error && error.message === "unsupported-image";
    if (invalidInput) {
      const { error: removeError } = await sourceStore.remove([asset.originalPath]);
      if (removeError) return { ok: false as const, error: "Ảnh không hợp lệ và chưa xoá được tệp gốc trong kho riêng. Thử lại thao tác." };
      await withService((tx) => tx.delete(media).where(eq(media.id, asset.id)));
      return { ok: false as const, error: "Tệp không phải ảnh JPG, PNG hoặc WebP hợp lệ, hoặc kích thước ảnh quá lớn." };
    }
    if (error instanceof Error && error.message === "media-processor-not-configured") {
      return { ok: false as const, error: "Chưa cấu hình dịch vụ xử lý ảnh riêng. Hãy kiểm tra MEDIA_PROCESSOR_URL và MEDIA_PROCESSOR_SECRET." };
    }
    return { ok: false as const, error: "Chưa xử lý được ảnh. Hãy thử tải lại; ảnh gốc sẽ được kiểm tra lại." };
  }
}

export async function abortMediaUpload(mediaId: string, actorStaffId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(mediaId)) return;
  const [asset] = await withService((tx) => tx.select().from(media).where(eq(media.id, mediaId)).limit(1));
  if (!asset || asset.createdBy !== actorStaffId || asset.status === "ready") return;
  const storage = createStorageAdmin();
  const [sourceRemoval, variantsRemoval] = await Promise.all([
    asset.originalPath ? storage.storage.from(SOURCE_BUCKET).remove([asset.originalPath]) : Promise.resolve({ error: null }),
    storage.storage.from(MEDIA_BUCKET).remove(Object.values(asset.paths)),
  ]);
  if (sourceRemoval.error || variantsRemoval.error) return;
  await withService((tx) => tx.delete(media).where(eq(media.id, asset.id)));
}
