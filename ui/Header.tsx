import Link from "next/link";
import { CitySelector } from "./CitySelector";
import styles from "./site.module.css";

export function Header({ city }: { city: string | null }) {
  return (
    <header className={styles.header}>
      <Link href="/" className={styles.logo} aria-label="X Kịch Bản Sát, về trang chủ">
        <span aria-hidden="true">
          <svg width="30" height="30" viewBox="0 0 29 28" fill="currentColor">
            <path d="M1 2L12 13 3 25 10 22 15 16 24 26 22 20 18 14 27 1 21 4 15 10 9 4Z M3 5L8 3 13 9 10 9ZM20 15L28 23 25 23Z" />
          </svg>
        </span>
        Kịch Bản Sát
      </Link>
      <nav className={styles.nav} aria-label="Điều hướng chính">
        <Link href="/">Khám phá</Link>
        <Link href="/kich-ban">Kịch bản</Link>
        <Link href="/ghep-keo">Ghép kèo</Link>
        <Link href="/huong-dan-tan-thu">Tân thủ</Link>
        <Link href="/dat-lich" className={styles.book}>
          Đặt lịch
        </Link>
      </nav>
      <CitySelector city={city} />
      <Link
        style={{ display: "grid", placeItems: "center", minWidth: 44, height: 44 }}
        aria-label="Tìm kịch bản"
        href="/kich-ban#tim-kiem"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
          <circle cx="10" cy="10" r="7" />
          <path d="m15 15 7 7" />
        </svg>
      </Link>
    </header>
  );
}
