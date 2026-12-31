import Image from "next/image";
import Link from "next/link";
import rows from "./classics.json";
import styles from "./classics.module.css";

const covers = new Map([
  ["Tuyết hương liên hoàn án", "tuyet-huong-lien-hoan-an"],
  ["Cuộc gọi đến", "cuoc-goi-den"],
  ["Yandere Nhật ký tâm thần phân liệt 1", "yandere-1"],
]);

export function Classics({ full = false }: { full?: boolean }) {
  return (
    <section className={styles.chart} aria-label="Kịch bản kinh điển">
      <div className={styles.heading}>
        <h2>Kịch bản kinh điển</h2>
        {!full && <Link href="/bang-xep-hang?bang=kinh-dien">Xem đủ {rows.length} hạng →</Link>}
      </div>
      <ol className={full ? styles.list : styles.preview}>
        {rows.slice(0, full ? rows.length : 3).map(([name, date], index) => {
          const slug = covers.get(name);
          return (
            <li key={name}>
              <span>#{index + 1}</span>
              {slug ? (
                <Link href={"/kich-ban/" + slug}>
                  <Image src={"/covers/thumb/" + slug + "-144.webp"} alt="" width={40} height={56} unoptimized />
                  {name}
                </Link>
              ) : <strong>{name}</strong>}
              {full && <small>{date}</small>}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
