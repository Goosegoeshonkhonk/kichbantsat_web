import { chinaRanking } from "@/modules/booking";
import { publicPage } from "@/lib/seo";
import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Scene } from "@/ui/Scene";
import { Guides, MatchBoard } from "../../Boards";
import GuestLoading from "../../GuestLoading";
import { discover } from "../../discovery";
import { formatDuration, formatPlayers, formatVnd } from "@/ui/format";
import { getCachedPublicScenario } from "../../content-data";
import styles from "@/ui/scenario-detail.module.css";

type Props = PageProps<"/kich-ban/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await io();
  const { slug } = await params;
  const scenario = await getCachedPublicScenario(slug);
  if (!scenario) return { title: "Không tìm thấy hồ sơ" };
  return publicPage(
    `/kich-ban/${scenario.slug}`,
    scenario.metaTitle || scenario.name,
    scenario.metaDescription || scenario.lede || `Hồ sơ kịch bản nhập vai ${scenario.name}.`,
    scenario.coverUrl ? { url: scenario.coverUrl, alt: scenario.coverAlt || scenario.name } : undefined,
  );
}

export default async function ScenarioDetailPage({ params }: Props) {
  await io();
  const { slug } = await params;
  const scenario = await getCachedPublicScenario(slug);
  if (!scenario) notFound();
  return (
    <Suspense fallback={<GuestLoading />}>
      <ScenarioDetail scenario={scenario} slug={slug} />
    </Suspense>
  );
}

type Scenario = NonNullable<Awaited<ReturnType<typeof getCachedPublicScenario>>>;

async function ScenarioDetail({ scenario, slug }: { scenario: Scenario; slug: string }) {
  const [{ city, ranking }, chart] = await Promise.all([discover(), chinaRanking("month")]);
  const chinaRank = chart?.rows.find((row) => row.slug === slug)?.rank;
  const locations = scenario.locations.filter((l) => !city || l.city === city);
  const rank = ranking.findIndex((r) => r.slug === slug) + 1;

  return (
    <main className={styles.page}>
      <nav className={styles.breadcrumb} aria-label="Đường dẫn">
        <Link href="/kich-ban">Kho kịch bản</Link>
        <span aria-hidden="true">/</span>
        <span>{scenario.name}</span>
      </nav>
      <article className={styles.caseFile}>
        <div className={styles.cover}>
          <Scene card={scenario} animated priority />
          <span className="caseRibbon">{[scenario.badge, ...scenario.genres].find(t=>t && t.length<=14) || "Nhập vai"}</span>
        </div>
        <div className={styles.content}>
          <p className={styles.kicker}>{scenario.genres.join(" · ") || "KỊCH BẢN NHẬP VAI"}</p>

          <h1>{scenario.name}</h1>
          <p className={styles.lede}>{scenario.lede ?? "Thông tin câu chuyện đang được cập nhật."}</p>
          <dl className={styles.facts}>
            <div>
              <dt>Số người</dt>
              <dd>{formatPlayers(scenario.playersMin, scenario.playersMax)}</dd>
            </div>
            <div>
              <dt>Thời lượng</dt>
              <dd>{formatDuration(scenario.durationMin, scenario.durationMax)}</dd>
            </div>
            <div>
              <dt>Giá ban ngày</dt>
              <dd>{formatVnd(scenario.priceDay)} / người</dd>
            </div>
            <div>
              <dt>Giá tối · sau 20 giờ</dt>
              <dd>{formatVnd(scenario.priceNight)} / người</dd>
            </div>
            {scenario.ageMin && (
              <div>
                <dt>Độ tuổi</dt>
                <dd>{scenario.ageMin}+</dd>
              </div>
            )}
            <div>
              <dt>Độ khó</dt>
              <dd>{scenario.lede?.includes("6 sao") ? "6 sao" : scenario.difficulty+"/5"}</dd>
            </div>
            {scenario.horror > 0 && <div>
              <dt>Mức kinh dị</dt>
              <dd>{scenario.horror}/5</dd>
            </div>}
          </dl>

          {scenario.description && <section className={styles.story} aria-labelledby="story-title">
            <p className={styles.kicker}>GHI CHÚ TRONG HỒ SƠ</p>
            <h2 id="story-title">Bối cảnh</h2>
            <p>{scenario.description}</p>
          </section>}

          <section className={styles.locations} aria-labelledby="locations-title">
            <p className={styles.kicker}>ĐỊA ĐIỂM CHƠI</p>
            <h2 id="locations-title">Cơ sở có hồ sơ này</h2>
            {locations.length ? (
              <ul>
                {locations.map((location) => (
                  <li key={location.slug}>
                    <Link href={`/co-so/${location.slug}`}>
                      {location.name}
                      <span>{location.city}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p>Danh sách cơ sở đang được xác minh. Vui lòng kiểm tra lại trước khi đặt lịch.</p>
            )}
          </section>

          <div className={styles.actions}>
            <Link href={`/dat-lich?kich-ban=${scenario.slug}`} className={styles.primary}>
              Tìm lịch chơi <span aria-hidden="true">→</span>
            </Link>
            <Link href="/kich-ban" className={styles.back}>
              Quay lại thư viện
            </Link>
          </div>
        </div>
      </article>
      <section className="board">
        <h2>Thứ hạng tháng này</h2>
        <Link href="/bang-xep-hang">X Việt Nam · {rank ? "#" + rank : "Chưa có hạng"} ↗</Link> ·{" "}
        <Link href="/bang-xep-hang?nuoc=cn">
          Trung Quốc · {chinaRank ? "#" + chinaRank + " tháng này" : "Chưa có dữ liệu"}
        </Link>
      </section>
      <Guides slug={slug} />
      <MatchBoard compact params={{ "kich-ban": slug }} />
      <div className="fixedActions">
        <strong>{scenario.name}</strong>
        <Link className="paperLink" href={"/ghep-keo?kich-ban=" + slug}>
          Ghép team
        </Link>
        <Link className="redLink" href={"/dat-lich?kich-ban=" + slug}>
          Đặt lịch →
        </Link>
      </div>
    </main>
  );
}
