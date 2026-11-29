import type { Metadata } from "next";
import Link from "next/link";
import styles from "@/ui/home.module.css";

export const metadata: Metadata = { title: "Không tìm thấy trang", robots: { index: false } };

// Every unknown address, including guest pages later milestones will build (Global Constraint: Vietnamese only).
export default function NotFound() {
  return (
    <div className="surface-night" style={{ minHeight: "100dvh", display: "grid", placeItems: "center", padding: 24 }}>
      <main className={`${styles.letter} surface-paper`} style={{ width: "min(100%, 520px)", transform: "none" }}>
        <h1>Không tìm thấy trang</h1>
        <p>Trang bạn mở không có hoặc chưa được làm xong. Bạn quay về trang chủ để chọn kịch bản nhé.</p>
        <div className={styles.actions}>
          <Link href="/" className={styles.primary}>
            Về trang chủ
          </Link>
        </div>
      </main>
    </div>
  );
}
