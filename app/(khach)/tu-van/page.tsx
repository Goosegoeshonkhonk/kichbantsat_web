import { BookIcon } from "@/ui/BookIcon";
import { io } from "next/cache";
import Link from "next/link";
import { experience, recommend } from "@/modules/content";
import { Scene } from "@/ui/Scene";
import { formatDifficulty, formatDuration, formatPlayers, formatVnd } from "@/ui/format";
import { discover } from "../discovery";

export const metadata = { title: "Gợi ý kịch bản", robots: { index: false } };

export default async function Advisor({ searchParams }: PageProps<"/tu-van">) {
  await io();
  const q = await searchParams;
  const values = (key: string) => {
    const value = q[key];
    return typeof value === "string" ? [value] : (value ?? []);
  };
  const number = (key: string) => {
    const raw = values(key)[0];
    return raw && /^\d{1,7}$/.test(raw) ? Number(raw) : undefined;
  };
  const { cards, scripts, collections, city } = await discover();
  const beginners = collections.find((c) => c.key === "de")?.items;
  const candidates = cards.flatMap((card) => {
    const details = scripts.find((s) => s.slug === card.slug);
    return details ? [{ ...card, ...details, beginner: beginners?.find((b) => b.slug === card.slug)?.reason }] : [];
  });
  const durations = candidates.map(c=>c.durationMax);
  const minimum = durations.length ? Math.min(...durations) : 1;
  const genres = [...new Set(candidates.flatMap((c) => c.genres))];
  const played = number("da-choi");
  const choices = values("gu");
  const skip = values("bo-qua");
  const avoidHorror = q.nhe === "1";
  const results = recommend(candidates, {
    played,
    genres: choices,
    skip,
    avoidHorror,
    players: number("nguoi"),
    minutes: number("phut"),
    budget: number("gia"),
    youngest: number("tuoi"),
  });
  return (
    <main className="nightPage advisor">
      <h1>Gợi ý kịch bản</h1>
      {!!beginners?.length && <section><h2>Dễ nhập môn</h2><div className="tickets">
        {beginners.slice(0,3).map(c=><Link key={c.slug} className="ticketArt" href={"/kich-ban/"+c.slug}><Scene card={c}/><h3>{c.name}</h3></Link>)}
      </div></section>}
      <p>{city || "Tất cả thành phố"} · Bạn có thể bỏ qua bất kỳ câu nào.</p>
      <form method="get" action="/tu-van#goi-y">
        <fieldset>
          <legend>01 / Bạn đã chơi bao nhiêu kịch bản?</legend>
          <div className="preferences">
            {[
              ["", "Nhóm nhiều trình độ"],
              ["0", "0–2"],
              ["3", "3–5"],
              ["6", "6–12"],
              ["13", "Trên 12"],
            ].map(([v, label]) => (
              <label key={v}>
                <input
                  type="radio"
                  name="da-choi"
                  value={v}
                  defaultChecked={experience(played) === experience(v ? Number(v) : undefined)}
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>02 / Bạn thích thể loại nào?</legend>
          <div className="preferences">
            {genres.map((g) => (
              <label key={g}>
                <input type="checkbox" name="gu" value={g} defaultChecked={choices.includes(g)} />
                {g}
              </label>
            ))}
            <label>
              <input name="nhe" type="checkbox" value="1" defaultChecked={avoidHorror} />
              Tránh kinh dị
            </label>
          </div>
          <details>
            <summary>Bỏ qua hồ sơ đã chơi ({skip.length})</summary>
            <div className="preferences">
              {candidates.map((c) => (
                <label key={c.slug}>
                  <input type="checkbox" name="bo-qua" value={c.slug} defaultChecked={skip.includes(c.slug)} />
                  {c.name}
                </label>
              ))}
            </div>
          </details>
        </fieldset>
        <fieldset>
          <legend>03 / Nhóm có giới hạn nào?</legend>
          <div className="limits">
            {[
              ["nguoi", "Số người", 20],
              ["phut", "Thời gian (phút)", 1440],
              ["gia", "Ngân sách tối đa mỗi người (đ)", 9999999],
              ["tuoi", "Tuổi nhỏ nhất", 120],
            ].map(([name, label, max]) => (
              <label key={name}>
                {label}
                <input
                  name={String(name)}
                  type="number"
                  inputMode="numeric"
                  min={name==="phut" ? minimum : 1}
                  max={max}
                  placeholder="Tùy chọn"
                  defaultValue={number(String(name))}
                />
                {name==="phut" && durations.length>0 && <small role="status" data-duration>Để chơi trọn buổi, dự trù {minimum}–{Math.max(...durations)} phút.</small>}
              </label>
            ))}
          </div>
        </fieldset>
        <button className="redLink" name="xem" value="1">
          Xem gợi ý →
        </button>{" "}
        <Link className="paperLink" href="/tu-van">
          Chọn lại
        </Link>
      </form>
      {q.xem && (
        <section id="goi-y" className="board">
          <h2>{results.length ? "Kịch bản gợi ý" : "Chưa có kịch bản phù hợp"}</h2>
          {!results.length && (
            <p>
              Thử đổi số người, thời gian hoặc ngân sách. Nếu đi lẻ, bạn có thể <Link href="/ghep-keo">ghép kèo ↗</Link>{" "}
              hoặc <a href="https://www.facebook.com/kichbansat">nhắn tiệm ↗</a>.
            </p>
          )}
          {experience(played) === "new" && (
            <p>
              <Link href="/huong-dan-tan-thu">Lần đầu chơi? Xem hướng dẫn →</Link>
            </p>
          )}
          <div className="tickets">
            {results.map(({ card: c, day, night, genres: matched }) => (
              <article className="ticket" key={c.slug}>
                <Link className="ticketArt" href={"/kich-ban/" + c.slug}>
                  <Scene card={c} />
                  <h3>{c.name}</h3>
                </Link>
                <div className="suggestion">
                  <strong>
                    {matched.length ? matched.join(" · ") : choices.length ? "Gợi ý khác gu" : c.genres.join(" · ")}
                  </strong>
                  {c.beginner && <p>{c.beginner}</p>}
                  <p>
                    {formatPlayers(c.playersMin, c.playersMax)} · {formatDuration(c.durationMin, c.durationMax)}
                    <br />
                    {day && "Ngày " + formatVnd(c.priceDay)}
                    {day && night && " · "}
                    {night && "Sau 20 giờ " + formatVnd(c.priceNight)}
                  </p>
                  <p>
                    Độ khó {formatDifficulty(c.difficulty)} · Kinh dị {c.horror}/5{c.ageMin ? " · " + c.ageMin + "+" : ""}
                  </p>
                  <Link className="paperLink" href={"/kich-ban/" + c.slug}>
                    <span className="readCase"><BookIcon/> Đọc hồ sơ</span>
                  </Link>
                </div>
              </article>
            ))}
          </div>
          <Link className="redLink" href="/kich-ban">
            Xem toàn bộ hồ sơ →
          </Link>
        </section>
      )}
    </main>
  );
}
