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
    <p><Link href="/admin">← Cần xử lý</Link></p>
    <section className={styles.actions} aria-label="Tạo nội dung">
      {[{ type: "scenario", label: "Tạo hồ sơ" }, { type: "news", label: "Tạo bản tin" }, { type: "page", label: "Tạo trang thông tin" }, { type: "faq", label: "Tạo câu hỏi" }, { type: "location", label: "Tạo cơ sở" }].map((option) => <form action={createContentAction} key={option.type}><input type="hidden" name="entityType" value={option.type} /><button className={styles.button}>{option.label} +</button></form>)}
    </section>
    {items.length ? items.map((item) => <article className={styles.scheduleItem} key={`${item.entityType}-${item.entityId}`}>
      <div><strong>{item.title}</strong><p>{contentEntityLabel(item.entityType)} · {item.status}{item.hasDraft ? " · có bản nháp" : ""}</p></div>
      <Link className={styles.button} href={`/admin/noi-dung/${item.entityType}/${item.entityId}`}>Mở sửa →</Link>
    </article>) : <p className={styles.notice}>Chưa có nội dung trong DB. Hãy tạo nội dung ban đầu trước khi mở bán.</p>}
  </main>;
}

export default function ContentAdminPage() {
  return <Suspense fallback={<main className={styles.main}>Đang tải nội dung…</main>}><ContentList /></Suspense>;
}
