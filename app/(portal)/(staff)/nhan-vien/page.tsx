import type { Metadata } from "next";
import styles from "@/ui/ops.module.css";

export const metadata: Metadata = { title: "Ca của tôi", robots: { index: false } };

export default function MyShiftsPage() {
  return (
    <main className={styles.main}>
      <h1>Ca của tôi</h1>
      <p>Sẽ có ở đợt 1: các ca đã xuất cho bạn, khách, cọc và ghi chú.</p>
    </main>
  );
}
