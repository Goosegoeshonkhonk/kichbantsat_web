"use client";

import Image from "next/image";
import { createClient } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { abortMediaUploadAction, completeMediaUploadAction, createMediaUploadTargetsAction } from "./media-actions";
import styles from "@/ui/ops.module.css";

const WIDTHS = [480, 960, 1600] as const;
const MAX_BYTES = 10 * 1024 * 1024;

function toWebp(bitmap: ImageBitmap, width: number) {
  const ratio = Math.min(1, width / bitmap.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
  canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Trình duyệt không hỗ trợ xử lý ảnh.");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Không chuyển được ảnh sang WebP.")), "image/webp", 0.86));
}

export function MediaUploadField({ name, altName, label, initialUrl, initialAlt, projectUrl, publishableKey, library }: { name: string; altName: string; label: string; initialUrl: unknown; initialAlt: unknown; projectUrl: string; publishableKey: string; library: { id: string; label: string; alt: string; url: string }[] }) {
  const [url, setUrl] = useState(String(initialUrl ?? ""));
  const [alt, setAlt] = useState(String(initialAlt ?? ""));
  const [previewUrl, setPreviewUrl] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => () => { if (previewUrl.startsWith("blob:")) URL.revokeObjectURL(previewUrl); }, [previewUrl]);

  async function upload(file: File) {
    setBusy(true);
    setMessage("Đang tối ưu ảnh và tải lên…");
    let bitmap: ImageBitmap | null = null;
    let pendingMediaId = "";
    try {
      if (!projectUrl || !publishableKey) throw new Error("Kho ảnh chưa được cấu hình cho website.");
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > MAX_BYTES) throw new Error("Chọn ảnh JPG, PNG hoặc WebP, tối đa 10 MB.");
      bitmap = await createImageBitmap(file);
      if (bitmap.width > 20_000 || bitmap.height > 20_000 || bitmap.width * bitmap.height > 100_000_000) throw new Error("Ảnh có kích thước quá lớn.");
      const blobs = await Promise.all(WIDTHS.map((width) => toWebp(bitmap!, width)));
      const targets = await createMediaUploadTargetsAction({ name: file.name, alt, width: bitmap.width, height: bitmap.height });
      if (!targets.ok) throw new Error(targets.error);
      pendingMediaId = targets.mediaId;
      const client = createClient(projectUrl, publishableKey, { auth: { persistSession: false, autoRefreshToken: false } });
      await Promise.all(targets.targets.map(async (target, index) => {
        const { error } = await client.storage.from("public-media").uploadToSignedUrl(target.path, target.token, blobs[index], { contentType: "image/webp", cacheControl: "31536000" });
        if (error) throw new Error("Tải một trong các bản ảnh lên thất bại. Hãy thử lại.");
      }));
      const completed = await completeMediaUploadAction(targets.mediaId);
      if (!completed.ok) throw new Error(completed.error);
      pendingMediaId = "";
      const nextPreview = URL.createObjectURL(blobs[1]);
      setPreviewUrl((previous) => { if (previous.startsWith("blob:")) URL.revokeObjectURL(previous); return nextPreview; });
      setUrl(completed.url);
      setMessage("Đã tải ảnh lên và tạo ba kích cỡ WebP.");
    } catch (error) {
      if (pendingMediaId) {
        try { await abortMediaUploadAction(pendingMediaId); } catch { /* Keep the original upload error visible. */ }
      }
      setMessage(error instanceof Error ? error.message : "Không tải được ảnh. Thử lại sau.");
    } finally {
      bitmap?.close();
      setBusy(false);
    }
  }

  return <div className={styles.field}>
    <span>{label}</span>
    <input type="hidden" name={name} value={url} />
    <label>Mô tả ảnh (alt)<input name={altName} value={alt} maxLength={500} onChange={(event) => setAlt(event.currentTarget.value)} placeholder="Mô tả ngắn gọn nội dung ảnh" /></label>
    <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={(event) => { const file = event.currentTarget.files?.[0]; if (file) void upload(file); event.currentTarget.value = ""; }} />
    {url && <p className={styles.copy}>Ảnh đang dùng: <a href={url} target="_blank" rel="noreferrer">Mở ảnh</a></p>}
    {previewUrl && <Image className={styles.previewImage} src={previewUrl} alt="Ảnh WebP vừa tải lên" width={960} height={540} unoptimized />}
    <small>Nhận JPG, PNG hoặc WebP · tối đa 10 MB. Ảnh được mã hoá lại và bỏ metadata gốc.</small>
    <p className={styles.error} aria-live="polite">{message}</p>
    {library.length > 0 && <div className={styles.mediaLibrary}><strong>Ảnh đã tải lên gần đây</strong><div>{library.map((item) => <button type="button" className={styles.mediaChoice} key={item.id} onClick={() => { setUrl(item.url); setAlt(item.alt); setPreviewUrl(item.url); setMessage(`Đã chọn ${item.label}.`); }}><Image src={item.url} alt="" width={88} height={62} unoptimized /><span>{item.label}</span></button>)}</div></div>}
  </div>;
}
