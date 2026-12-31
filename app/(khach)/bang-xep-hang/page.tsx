import { Classics } from "@/ui/Classics";
import { RankingTabs, rankLabel, rankingMetric, ranked } from "@/ui/RankingTabs";
import { io } from "next/cache";
import { publicPage } from "@/lib/seo";
import { discoveryData, chinaRanking } from "@/modules/booking";
import { Scene } from "@/ui/Scene";
import Link from "next/link";
import { communityIndex } from "@/modules/booking";
import { getCachedHomeData } from "../home-data";
import { rankingOrPreview } from "../preview-ranking";
export async function generateMetadata() {
  await io();
  const metadata = publicPage(
    "/bang-xep-hang",
    "Bảng xếp hạng kịch bản",
    "Các kịch bản được chơi nhiều tại X theo ngày, tháng, quý và năm.",
  );
  return (await communityIndex())["bang-xep-hang"] ? metadata : { ...metadata, robots: { index: false } };
}
export default async function Page({ searchParams }: PageProps<"/bang-xep-hang">) {
  await io();
  const q = await searchParams;
  if (q.bang === "kinh-dien") return (
    <main className="nightPage">
      <h1>Bảng xếp hạng</h1>
      <nav className="indexTabs">
        <Link href="/bang-xep-hang?ky=month">X Việt Nam</Link>
        <Link href="/bang-xep-hang?nuoc=cn">Trung Quốc</Link>
        <Link href="?bang=kinh-dien" aria-current="page">Kinh điển</Link>
      </nav>
      <Classics full />
    </main>
  );
  const period = q.ky === "day" || q.ky === "quarter" || q.ky === "year" ? q.ky : "month";
  const china = q.nuoc === "cn";
  const issue = china ? await chinaRanking(period) : null;
  const metric = rankingMetric(q.theo);
  const local = china
    ? null
    : rankingOrPreview((await discoveryData(null, period)).ranking, (await getCachedHomeData()).scenarios);
  const rows = china ? (issue?.rows ?? []) : ranked(local!.rows, metric);
  const format = new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Shanghai" });
  return (
    <main className="nightPage">
      <h1>Bảng xếp hạng</h1>
      <nav className="indexTabs">
        <Link href={"?ky=" + period + "&theo=" + metric} aria-current={!china}>
          X Việt Nam
        </Link>
        <Link href={"?nuoc=cn&ky=" + period + "&theo=" + metric} aria-current={china}>
          Trung Quốc
        </Link>
        <Link href="?bang=kinh-dien">Kinh điển</Link>
      </nav>
      <nav className="indexTabs">
        {[
          ["day", "Ngày"],
          ["month", "Tháng"],
          ["quarter", "Quý"],
          ["year", "Năm"],
        ].map(([key, label]) => (
          <Link key={key} aria-current={period === key} href={"?ky=" + key + "&theo=" + metric + (china ? "&nuoc=cn" : "")}>
            {label}
          </Link>
        ))}
      </nav>
      {!china && <RankingTabs metric={metric} period={period} />}
      {china && issue && (
          <p>
              {format.format(issue.startsAt)} – {format.format(new Date(+issue.endsAt - 1))} · Giờ Trung Quốc ·{" "}
              {issue.method} ·{" "}
              <a href={issue.source} target="_blank" rel="noreferrer">
                Xem nguồn ↗
              </a>
          </p>
      )}
      {local?.sample && <p className="sampleNote">Số liệu minh hoạ</p>}
      {!rows.length && <><p role="status">Chưa có số liệu cho kỳ này.</p><Classics /></>}
      <ol className="podium">
        {rows.map((r, i) => (
          <li key={r.slug}>
            <Link href={"/kich-ban/" + r.slug}>
              <Scene card={r} />
              <strong>#{"rank" in r ? r.rank : i + 1}</strong>
              <h3>{r.name}</h3>
              <p>{"original" in r ? r.original : rankLabel(r[metric], metric)}</p>
            </Link>
          </li>
        ))}
      </ol>
    </main>
  );
}
