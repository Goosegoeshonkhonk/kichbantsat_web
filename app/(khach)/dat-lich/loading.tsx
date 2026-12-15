import styles from "@/ui/publication.module.css";

export default function BookingLoading() {
  return <p className={styles.empty} role="status">Đang tìm cơ sở và lịch chơi còn chỗ…</p>;
}
