"use client";

import styles from "./route-error.module.css";

export function RouteError({ area, retry }: { area: "guest" | "staff" | "site"; retry: () => void }) {
  return (
    <main className={styles.page} aria-labelledby="route-error-title">
      <section className={styles.card}>
        <p className={styles.brand}>X Kịch Bản Sát <span>·</span> {area === "guest" ? "Hồ sơ" : area === "staff" ? "Nội bộ" : "Kết nối"}</p>
        <div className={styles.mark} aria-hidden="true">!</div>
        <p className={styles.eyebrow}>TẠM GIÁN ĐOẠN</p>
        <h1 id="route-error-title">Trang chưa thể mở</h1>
        <p className={styles.copy}>Thông tin chưa tải được lúc này. Bạn thử lại sau một chút nhé.</p>
        <button type="button" onClick={retry} className={styles.button}>Thử tải lại</button>
      </section>
    </main>
  );
}
