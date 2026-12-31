import Image from "next/image";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireRole } from "@/lib/auth/require-role";
import { contentEntityLabel, getAdminContentIndex } from "@/modules/content";
import styles from "@/ui/ops.module.css";
import { createContentAction } from "./actions";

export const metadata: Metadata = { title: "Nội dung website", robots: { index: false } };

async function ContentList() {
  await requireRole("admin.enter");
  const items = await getAdminContentIndex();
  return <main className={styles.main}>
    <p className={styles.kicker}>QUẢN TRỊ · CMS</p><h1>Nội dung website</h1>
    <p className={styles.copy}>Sửa bản nháp, xem lại rồi đăng. Trang khách chỉ đổi sau khi bấm “Đăng thay đổi”.</p>
    <div className={styles.shortcuts}><Link href="/admin/cong-dong">Trang chủ<span>Bộ sưu tập, DM và đánh giá →</span></Link><Link href="/admin/chien-dich">Quảng bá<span>Banner và cửa sổ bật lên →</span></Link><a href="/" target="_blank" rel="noreferrer">Xem website <span>Mở trang khách ↗</span></a></div>
    <section className={`${styles.actions} ${styles.createActions}`} aria-label="Tạo nội dung">
      {[{ type: "scenario", label: "Tạo hồ sơ" }, { type: "news", label: "Tạo bản tin" }, { type: "page", label: "Tạo trang thông tin" }, { type: "faq", label: "Tạo câu hỏi" }, { type: "location", label: "Tạo cơ sở" }].map((option) => <form action={createContentAction} key={option.type}><input type="hidden" name="entityType" value={option.type} /><button className={styles.button}>{option.label} +</button></form>)}
    </section>
    {items.length ? items.map((item) => <article className={styles.scheduleItem} key={`${item.entityType}-${item.entityId}`}>
      <div className={styles.thumb}>{item.image && <Image src={item.image} width={52} height={70} unoptimized alt=""/>}<div><strong>{item.title}</strong><p>{contentEntityLabel(item.entityType)} · {({published:"Đang đăng",draft:"Nháp",active:"Đang dùng",hidden:"Đã ẩn"} as Record<string,string>)[item.status]??item.status}{item.hasDraft ? " · có bản nháp" : ""}</p></div></div>
      <Link className={styles.button} href={`/admin/noi-dung/${item.entityType}/${item.entityId}`}>Mở sửa →</Link>
    </article>) : <p className={styles.notice}>Chưa có nội dung trong DB. Hãy tạo nội dung ban đầu trước khi mở bán.</p>}
  </main>;
}

export default function ContentAdminPage() {
  return <Suspense fallback={<main className={styles.main}>Đang tải nội dung…</main>}><ContentList /></Suspense>;
}
