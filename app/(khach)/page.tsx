import { Classics } from "@/ui/Classics";
import { currentOffer } from "@/modules/booking";
import { getSelectedCity } from "@/lib/city";
import { JsonLd } from "@/ui/JsonLd";
import { Promotion } from "@/ui/Promotion";
import { io } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";
import { ScriptCard } from "@/ui/ScriptCard";
import { Scene } from "@/ui/Scene";
import { Spotlight } from "@/ui/Spotlight";
import { RankingTabs, rankLabel, rankingMetric, ranked } from "@/ui/RankingTabs";
import { About } from "./About";
import { MatchBoard } from "./Boards";
import GuestLoading from "./GuestLoading";
import { discover } from "./discovery";
import { orderByShelf } from "@/ui/filter-scenarios";
import { publicPage, siteSchema } from "@/lib/seo";

export const metadata = publicPage(
  "/",
  "Kịch bản sát Hà Nội, TP.HCM",
  "Tiệm kịch bản sát tại Hà Nội, TP.HCM, Hải Phòng và Bắc Ninh. Chọn kịch bản theo gu, số người và thời lượng, xem giá rồi đặt lịch chơi.",
);

export default function HomePage(props: PageProps<"/">) {
  return (
    <Suspense fallback={<GuestLoading />}>
      <Home {...props} />
    </Suspense>
  );
}

async function Home({ searchParams }: PageProps<"/">) {
  await io();
  const [{ city, collections, cards, ranking, rankingSample, figures, featured, shelvesBySlug }, offer] = await Promise.all([
    discover(),
    getSelectedCity().then((selected) => currentOffer(selected)),
  ]);
  const metric = rankingMetric((await searchParams).theo);
  const leaders = ranked(ranking, metric).slice(0, 3);
  return (
    <main>
      <JsonLd data={siteSchema()} />
      <Spotlight shelves={collections} featured={featured} />
      <div className="nightPage homeFlow">
        <Promotion offer={offer} />
        <section className="board" id="xep-hang">
          <div className="boardHead">
            <h2>Bảng xếp hạng</h2>
            <Link href={"/bang-xep-hang?theo=" + metric}>Xem theo kỳ →</Link>
          </div>
          {!leaders.length && <Classics />}
          {ranking.length > 0 && <RankingTabs metric={metric} />}
          {!leaders.length && ranking.length > 0 && <p>Chưa có dữ liệu tháng này cho tiêu chí đã chọn.</p>}
          {rankingSample && <p className="sampleNote">Số liệu minh hoạ</p>}
          {leaders.length > 0 && <ol className="podium">
            {leaders.map((r, i) => (
              <li key={r.slug}>
                <Link href={"/kich-ban/" + r.slug}>
                  <Scene card={r} />
                  <strong>#{i + 1}</strong>
                  <h3>{r.name}</h3>
                  <p>{rankLabel(r[metric], metric)} · Tháng này</p>
                </Link>
              </li>
            ))}
          </ol>}
        </section>
        <section className="board">
          <div className="boardHead">
            <h2>Kho kịch bản</h2>
            <Link href="/kich-ban">Lọc kịch bản →</Link>
          </div>
          <div className="tickets posterWall">
            {orderByShelf(cards, collections).map((card) => (
              <ScriptCard key={card.slug} scenario={card} shelves={shelvesBySlug[card.slug]} />
            ))}
          </div>
        </section>
        <Link className="helpMe" href="/tu-van">
          Chưa biết chọn gì? <em>Gợi ý kịch bản</em> <span>→</span>
        </Link>
        {/* Open groups and branches load on their own, so the top of the page does not wait for them. */}
        <Suspense fallback={null}><MatchBoard compact /></Suspense>
        {figures && (
          <dl className="figures">
            {[
              [figures.plays.toLocaleString("vi-VN") + "+", "ca chơi"],
              [figures.visits.toLocaleString("vi-VN") + "+", "lượt khách"],
              [figures.years, "hoạt động"],
            ].map(([n, label]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{n}</dd>
              </div>
            ))}
          </dl>
        )}
        <Suspense fallback={null}><About city={city} /></Suspense>
      </div>
    </main>
  );
}
