import type { Metadata } from "next";
import { io } from "next/cache";
import { LookupForm } from "./LookupForm";
import styles from "@/ui/publication.module.css";

export const metadata: Metadata = { title: "Tra cứu giữ chỗ", description: "Tra cứu yêu cầu giữ chỗ bằng mã và số điện thoại.", robots: { index: false } };

export default async function LookupPage() {
  await io();
  return <main className={styles.page}><p className={styles.eyebrow}>MÃ GIỮ CHỖ · THÔNG TIN RIÊNG</p><h1>Tra cứu yêu cầu</h1><p className={styles.intro}>Nhập mã giữ chỗ và đúng số điện thoại đã dùng. Liên kết xem lại chỉ được cấp sau khi xác minh.</p><LookupForm /></main>;
}
