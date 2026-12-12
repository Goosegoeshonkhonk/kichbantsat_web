import { io } from "next/cache";
import Link from "next/link";
import { ScriptCard } from "@/ui/ScriptCard";
import { OptimizedImage } from "@/ui/OptimizedImage";
import styles from "@/ui/home.module.css";
import { getCachedHomeData } from "./home-data";

export default async function HomePage() {
  await io();
  const { featured, scenarios } = await getCachedHomeData();
  // The featured scenario leads the list (spec-v0.1 mục 4.3, site_settings.featured_scenario).
  const ordered = featured ? [featured, ...scenarios.filter((s) => s.slug !== featured.slug)] : scenarios;

  return (
    <main className={styles.page}>
      <section className={styles.theatre} aria-labelledby="theatre-title">
        <div className={styles.art}>
          <OptimizedImage
            src="/illustrations/story-theatre.webp"
            alt="Sân khấu giấy mở ra từ một cuốn sách, nối những thế giới cổ trang, bí ẩn và tình cảm bằng sợi chỉ đỏ."
            width={1536}
            height={1024}
            sizes="(max-width: 720px) 100vw, 83vw"
            preload
          />
        </div>
        <div className={`${styles.letter} surface-paper`}>
          <h1 id="theatre-title">
            Tối nay,
            <br />
            bạn <em>là ai?</em>
          </h1>
          <p>
            Rời cuộc sống thường ngày.
            <br />
            Bước vào một câu chuyện, sống một vai diễn, mang về những cảm xúc rất thật.
          </p>
          <div className={styles.actions}>
            <Link href="/kich-ban" className={styles.primary}>
              Chọn câu chuyện của bạn <span aria-hidden="true">→</span>
            </Link>
            <Link href="/dat-lich" className={styles.secondary}>
              Tìm lịch chơi <span aria-hidden="true">↗</span>
            </Link>
          </div>
          <div className={styles.signoff}>
            <span>Mỗi kịch bản, một cuộc đời.</span>
            <strong aria-hidden="true">X KỊCH BẢN SÁT</strong>
          </div>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="scripts-title">
        <h2 id="scripts-title">Một vai diễn đang chờ bạn</h2>
        {ordered.length > 0 ? (
          <div className={styles.grid}>
            {ordered.map((s) => (
              <ScriptCard key={s.slug} scenario={s} />
            ))}
          </div>
        ) : (
          <p>Quán đang cập nhật kịch bản. Bạn quay lại sau nhé.</p>
        )}
      </section>
    </main>
  );
}
