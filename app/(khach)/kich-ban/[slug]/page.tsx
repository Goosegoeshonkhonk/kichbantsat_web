import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OptimizedImage } from "@/ui/OptimizedImage";
import { formatDuration, formatPlayers, formatVnd } from "@/ui/format";
import { getCachedPublicScenario } from "../../content-data";
import styles from "@/ui/scenario-detail.module.css";

type Props = PageProps<"/kich-ban/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await io();
  const { slug } = await params;
  const scenario = await getCachedPublicScenario(slug);
  if (!scenario) return { title: "Không tìm thấy hồ sơ" };
  return {
    title: scenario.metaTitle || scenario.name,
    description: scenario.metaDescription || scenario.lede || `Hồ sơ kịch bản nhập vai ${scenario.name}.`,
    openGraph: { title: scenario.metaTitle || scenario.name, description: scenario.metaDescription || scenario.lede || undefined, images: scenario.coverUrl ? [{ url: scenario.coverUrl, alt: scenario.coverAlt || scenario.name }] : [] },
  };
}

export default async function ScenarioDetailPage({ params }: Props) {
  await io();
  const { slug } = await params;
  const scenario = await getCachedPublicScenario(slug);
  if (!scenario) notFound();

  return (
    <main className={styles.page}>
      <nav className={styles.breadcrumb} aria-label="Đường dẫn">
        <Link href="/kich-ban">Thư viện hồ sơ</Link><span aria-hidden="true">/</span><span>{scenario.name}</span>
      </nav>
      <article className={styles.caseFile}>
        <div className={styles.cover}>
          {scenario.coverUrl ? <OptimizedImage src={scenario.coverUrl} alt={scenario.coverAlt || `Bìa hồ sơ ${scenario.name}`} width={720} height={900} sizes="(max-width: 760px) 100vw, 42vw" preload /> : <div className={styles.noCover}>Chưa có ảnh bìa</div>}
          <span className={styles.fileMark}>HỒ SƠ · {scenario.slug.toUpperCase()}</span>
        </div>
        <div className={styles.content}>
          <p className={styles.kicker}>{scenario.genres.join(" · ") || "KỊCH BẢN NHẬP VAI"}</p>
          {scenario.badge && <p className={styles.badge}>{scenario.badge}</p>}
          <h1>{scenario.name}</h1>
          <p className={styles.lede}>{scenario.lede ?? "Thông tin câu chuyện đang được cập nhật."}</p>
          <dl className={styles.facts}>
            <div><dt>Số người</dt><dd>{formatPlayers(scenario.playersMin, scenario.playersMax)}</dd></div>
            <div><dt>Thời lượng</dt><dd>{formatDuration(scenario.durationMin, scenario.durationMax)}</dd></div>
            <div><dt>Giá ban ngày</dt><dd>{formatVnd(scenario.priceDay)} / người</dd></div>
            <div><dt>Giá buổi tối</dt><dd>{formatVnd(scenario.priceNight)} / người</dd></div>
            {scenario.ageMin && <div><dt>Độ tuổi</dt><dd>{scenario.ageMin}+</dd></div>}
            <div><dt>Độ khó</dt><dd>{scenario.difficulty}/5</dd></div>
            <div><dt>Mức kinh dị</dt><dd>{scenario.horror}/5</dd></div>
          </dl>

          <section className={styles.story} aria-labelledby="story-title">
            <p className={styles.kicker}>GHI CHÚ TRONG HỒ SƠ</p>
            <h2 id="story-title">Bối cảnh</h2>
            <p>{scenario.description ?? scenario.lede ?? "Phần giới thiệu chi tiết đang được cập nhật."}</p>
          </section>

          <section className={styles.locations} aria-labelledby="locations-title">
            <p className={styles.kicker}>ĐỊA ĐIỂM CHƠI</p>
            <h2 id="locations-title">Cơ sở có hồ sơ này</h2>
            {scenario.locations.length ? (
              <ul>{scenario.locations.map((location) => <li key={location.slug}><Link href={`/co-so/${location.slug}`}>{location.name}<span>{location.city}</span></Link></li>)}</ul>
            ) : (
              <p>Danh sách cơ sở đang được xác minh. Vui lòng kiểm tra lại trước khi đặt lịch.</p>
            )}
          </section>

          <div className={styles.actions}>
            <Link href={`/dat-lich?kich-ban=${scenario.slug}`} className={styles.primary}>Tìm lịch chơi <span aria-hidden="true">→</span></Link>
            <Link href="/kich-ban" className={styles.back}>Quay lại thư viện</Link>
          </div>
        </div>
      </article>
    </main>
  );
}
