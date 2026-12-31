import { Classics } from "@/ui/Classics";
import { currentOffer } from "@/modules/booking";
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
  "Khám phá kịch bản nhập vai",
  "Chọn kịch bản sát theo gu, số người và thời lượng. Xem hồ sơ, cơ sở và lịch chơi tại X Kịch Bản Sát.",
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
  const { city, collections, cards, ranking, rankingSample, figures, featured, shelvesBySlug } = await discover();
  const metric = rankingMetric((await searchParams).theo);
  const leaders = ranked(ranking, metric).slice(0, 3);
  const schema = siteSchema();
  return (
    <main>
      {schema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }}
        />
      )}
      <Spotlight shelves={collections} featured={featured} />
      <div className="nightPage homeFlow">
        <Promotion offer={await currentOffer(city)} />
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
        <MatchBoard compact />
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
        <About city={city} />
      </div>
    </main>
  );
}
