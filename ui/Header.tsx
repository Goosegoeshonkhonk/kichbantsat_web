import Link from "next/link";
import { CitySelector } from "./CitySelector";
import styles from "./site.module.css";

export function Header({ city }: { city: string | null }) {
  return (
    <header className={styles.header}>
      <Link href="/" className={styles.logo} aria-label="X Kịch Bản Sát, về trang chủ">
        <span aria-hidden="true">X</span>Kịch Bản Sát
      </Link>
      <nav className={styles.nav} aria-label="Điều hướng chính">
        <Link href="/kich-ban">Khám phá</Link>
        <Link href="/co-so">Cơ sở</Link>
        <Link href="/tin-tuc">Tin tức</Link>
        <Link href="/ve-chung-toi">Về chúng tôi</Link>
      </nav>
      <CitySelector city={city} />
      <Link href="/dat-lich" className={styles.book}>
        Đặt lịch
      </Link>
    </header>
  );
}
