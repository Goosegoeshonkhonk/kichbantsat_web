import styles from "./site.module.css";

export function DemoNotice() {
  return (
    <p className={styles.demoNotice} role="note">
      <strong>Bản demo</strong>
      <span>Cơ sở, lịch mở bán và tin tức ở đây chỉ để thử giao diện, chưa phải lịch thật của tiệm.</span>
    </p>
  );
}
