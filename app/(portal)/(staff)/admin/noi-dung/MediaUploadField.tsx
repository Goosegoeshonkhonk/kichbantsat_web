"use client";

import { Scene } from "@/ui/Scene";
import { localImages, validImage } from "@/contracts/covers";
import Image from "next/image";
import { createClient } from "@supabase/supabase-js";
import { useState } from "react";
import { abortMediaUploadAction, completeMediaUploadAction, createMediaUploadTargetsAction } from "./media-actions";
import styles from "@/ui/ops.module.css";

const MAX_BYTES = 10 * 1024 * 1024;

export function MediaUploadField({ name, altName, label, initialUrl, initialAlt, slug, liveCover, canUpload, projectUrl, publishableKey, library }: { name: string; altName: string; label: string; initialUrl: unknown; initialAlt: unknown; slug?: string; liveCover?: string; canUpload:boolean; projectUrl: string; publishableKey: string; library: { id: string; label: string; alt: string; url: string }[] }) {
  const [url, setUrl] = useState(String(initialUrl ?? ""));
  const [alt, setAlt] = useState(String(initialAlt ?? ""));
  const options = [...library, ...localImages.map(({url,label})=>({id:url,url,label,alt:label}))];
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
    <div className={styles.artwork}>
      {url && validImage(url) && <figure><Image src={url} alt={alt||label} width={128} height={172} unoptimized /><figcaption>{slug?"Poster":"Ảnh bìa"}</figcaption></figure>}
      {slug && (!url||validImage(url)) && <figure><div><Scene card={{slug,coverUrl:url,name:alt}} /></div><figcaption>Ảnh trên trang hồ sơ</figcaption></figure>}
      {liveCover && liveCover!==url && validImage(liveCover) && <figure><Image src={liveCover} alt="Bìa hiện tại" width={128} height={172} unoptimized/><figcaption>Đang dùng trên web</figcaption></figure>}
    </div>
    <input type="hidden" name={name} value={url} />
    <label>Mô tả ảnh (alt)<input name={altName} value={alt} maxLength={500} onChange={(event) => setAlt(event.currentTarget.value)} placeholder="Mô tả ngắn gọn nội dung ảnh" /></label>
    {canUpload&&<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={(event) => { const file = event.currentTarget.files?.[0]; if (file) void upload(file); event.currentTarget.value = ""; }} />}
    <label>Đường dẫn ảnh<input ref={el=>{el?.setCustomValidity(url&&!validImage(url)?"Chọn ảnh trong thư viện hoặc nhập liên kết HTTPS.":"")}} value={url} disabled={busy} onChange={e=>setUrl(e.target.value.trim())} placeholder="https://…" /></label>
    {url && !validImage(url) && <p role="alert">Chọn ảnh bên dưới hoặc dán liên kết ảnh HTTPS.</p>}
    {canUpload?<small>Nhận JPG, PNG hoặc WebP · tối đa 10 MB. Máy chủ kiểm tra nội dung tệp, tạo 3 cỡ WebP rồi xoá ảnh gốc khỏi kho riêng.</small>:<small>Chọn ảnh trong thư viện hoặc dán liên kết ảnh HTTPS. Bản thử chưa bật tải tệp trực tiếp.</small>}
    <p className={styles.error} aria-live="polite">{message}</p>
    {options.length > 0 && <div className={styles.mediaLibrary}><strong>Thư viện ảnh</strong><div>{options.map((item) => <button type="button" className={styles.mediaChoice} key={item.id} disabled={busy} aria-pressed={item.url===url} onClick={() => { setUrl(item.url); setAlt(item.alt);  setMessage(`Đã chọn ${item.label}.`); }}><Image src={item.url} alt="" width={88} height={62} unoptimized /><span>{item.label}</span></button>)}</div></div>}
  </div>;
}
