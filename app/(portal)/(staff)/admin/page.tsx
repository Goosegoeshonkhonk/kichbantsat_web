import type { Metadata } from "next";
import styles from "@/ui/ops.module.css";

export const metadata: Metadata = { title: "Cần xử lý", robots: { index: false } };

export default function NeedsActionPage() {
  return (
    <main className={styles.main}>
      <h1>Cần xử lý</h1>
      <p>Sẽ có ở đợt 1: chỗ mới giữ, cọc cần xác nhận, ca thiếu người dẫn hoặc phòng.</p>
    </main>
  );
}
