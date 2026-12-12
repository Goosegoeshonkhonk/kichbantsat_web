"use client";

import Image from "next/image";
import { createClient } from "@supabase/supabase-js";
import { useState } from "react";
import { abortMediaUploadAction, completeMediaUploadAction, createMediaUploadTargetsAction } from "./media-actions";
import styles from "@/ui/ops.module.css";

const MAX_BYTES = 10 * 1024 * 1024;

export function MediaUploadField({ name, altName, label, initialUrl, initialAlt, projectUrl, publishableKey, library }: { name: string; altName: string; label: string; initialUrl: unknown; initialAlt: unknown; projectUrl: string; publishableKey: string; library: { id: string; label: string; alt: string; url: string }[] }) {
  const [url, setUrl] = useState(String(initialUrl ?? ""));
  const [alt, setAlt] = useState(String(initialAlt ?? ""));
  const [previewUrl, setPreviewUrl] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function upload(file: File) {
    setBusy(true);
    setMessage("Đang tải ảnh gốc vào kho riêng…");
    let pendingMediaId = "";
    try {
      if (!projectUrl || !publishableKey) throw new Error("Kho ảnh chưa được cấu hình cho website.");
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > MAX_BYTES) throw new Error("Chọn ảnh JPG, PNG hoặc WebP, tối đa 10 MB.");
      const targets = await createMediaUploadTargetsAction({ name: file.name, alt });
      if (!targets.ok) throw new Error(targets.error);
      pendingMediaId = targets.mediaId;
      const client = createClient(projectUrl, publishableKey, { auth: { persistSession: false, autoRefreshToken: false } });
      const { error: uploadError } = await client.storage.from("media-uploads").uploadToSignedUrl(targets.target.path, targets.target.token, file, { contentType: file.type, cacheControl: "3600" });
      if (uploadError) throw new Error("Tải ảnh gốc lên thất bại. Hãy thử lại.");
      setMessage("Đang kiểm tra ảnh và tạo các bản WebP trên máy chủ…");
      const completed = await completeMediaUploadAction(targets.mediaId);
      if (!completed.ok) throw new Error(completed.error);
      pendingMediaId = "";
      setPreviewUrl(completed.url);
      setUrl(completed.url);
      setMessage("Đã kiểm tra ảnh và tạo ba kích cỡ WebP trên máy chủ.");
    } catch (error) {
      if (pendingMediaId) {
        try { await abortMediaUploadAction(pendingMediaId); } catch { /* Keep the original upload error visible. */ }
      }
      setMessage(error instanceof Error ? error.message : "Không tải được ảnh. Thử lại sau.");
    } finally {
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
    <small>Nhận JPG, PNG hoặc WebP · tối đa 10 MB. Máy chủ kiểm tra nội dung tệp, tạo 3 cỡ WebP rồi xoá ảnh gốc khỏi kho riêng.</small>
    <p className={styles.error} aria-live="polite">{message}</p>
    {library.length > 0 && <div className={styles.mediaLibrary}><strong>Ảnh đã tải lên gần đây</strong><div>{library.map((item) => <button type="button" className={styles.mediaChoice} key={item.id} onClick={() => { setUrl(item.url); setAlt(item.alt); setPreviewUrl(item.url); setMessage(`Đã chọn ${item.label}.`); }}><Image src={item.url} alt="" width={88} height={62} unoptimized /><span>{item.label}</span></button>)}</div></div>}
  </div>;
}
