/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { getSelectedCity } from "@/lib/city";
import { listPublicBookingOptions, publicCommunity } from "@/modules/booking";
import { Scene } from "@/ui/Scene";
import { discover } from "./discovery";

type Query = Record<string, string | string[] | undefined>;
export async function MatchBoard({ params = {}, compact = false }: { params?: Query; compact?: boolean }) {
  const branch = typeof params["co-so"] === "string" ? params["co-so"] : undefined;
  const [{ cards, branches, selected, city }, options] = await Promise.all([
    branch ? discover(branch) : discover(),
    listPublicBookingOptions(),
  ]);
  const filter =
    typeof params["kich-ban"] === "string" && /^[a-z0-9-]+$/.test(params["kich-ban"]) ? params["kich-ban"] : undefined;
  const sort = params.sort;
  const matches = options.slots.flatMap((slot) => {
    if (!slot.isMatch || !slot.acceptsMatch) return [];
    const location = options.locations.find((l) => l.id === slot.locationId);
    const script = options.scenarios.find((s) => s.id === slot.scenarioId);
    const card = cards.find((c) => c.slug === script?.slug);
    if (!location || !script || !card || (selected && selected !== location.slug) || (filter && filter !== card.slug))
      return [];
    if (!options.scenarioLocationLinks.some((l) => l.scenarioId === script.id && l.locationId === location.id))
      return [];
    const max = Math.min(slot.seatsMax, script.playersMax);
    const missing = max - slot.seatsHeld + slot.waiting;
    return [{ slot, card, location, max, missing }];
  });
  if (sort === "missing") matches.sort((a, b) => a.missing - b.missing);
  if (sort === "name") matches.sort((a, b) => a.card.name.localeCompare(b.card.name, "vi"));
  const extra = (selected ? "&co-so=" + selected : "") + (filter ? "&kich-ban=" + filter : "");
  return (
    <section className="board">
      <div className="boardHead">
        {compact ? (
          <h2>
            <Link href="/ghep-keo">Ghép kèo ↗</Link>
          </h2>
        ) : (
          <h1>Ghép kèo</h1>
        )}
        <Link className="redLink" href={"/dat-lich?mode=open" + extra}>
          ＋ Mở kèo mới
        </Link>
      </div>
      {!compact && (
        <form className="filters" action="/ghep-keo">
          <select name="co-so" aria-label="Cơ sở" defaultValue={selected ?? ""}>
            <option value="">Tất cả cơ sở</option>
            {branches.map((b) => (
              <option key={b.slug} value={b.slug}>
                {b.name}
              </option>
            ))}
          </select>
          <select name="kich-ban" aria-label="Kịch bản" defaultValue={filter ?? ""}>
            <option value="">Tất cả kịch bản</option>
            {cards.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
          <div>
            {[
              ["time", "Sớm nhất"],
              ["missing", "Sắp đủ"],
              ["name", "Tên A–Z"],
            ].map(([key, label]) => (
              <button key={key} name="sort" value={key} aria-pressed={(sort || "time") === key}>
                {label}
              </button>
            ))}
          </div>
        </form>
      )}
      <div className="tickets">
        {matches.slice(0, compact ? 3 : undefined).map(({ card, slot, location, max, missing }) => (
          <article className="ticket" key={slot.id}>
            <Link href={"/kich-ban/" + card.slug} className="ticketArt">
              <Scene card={card} />
              <time dateTime={slot.startAt.toISOString()}>
                {slot.startAt.toLocaleDateString("en-GB", {
                  day: "2-digit",
                  month: "2-digit",
                  timeZone: "Asia/Ho_Chi_Minh",
                })}{" "}
                ·{" "}
                {slot.startAt.toLocaleTimeString("en-GB", {
                  hour: "2-digit",
                  minute: "2-digit",
                  timeZone: "Asia/Ho_Chi_Minh",
                })}
              </time>
              <h3>{card.name}</h3>
              <p>
                ⌖ {location.name}
                {!city && " · " + location.city}
              </p>
            </Link>
            <div className="stub">
              <div>
                <div className="dots" aria-hidden="true">
                  {Array.from({ length: max }, (_, i) => (
                    <i key={i} data-held={i < slot.seatsHeld - slot.waiting} />
                  ))}
                </div>
                {max-missing}/{max} đã xác nhận
                {slot.matchNote && <small style={{display:"block"}}>{slot.matchNote}</small>}
                {slot.waiting>0 && <small style={{display:"block",marginTop:6}}>{slot.waiting} người chờ xác nhận</small>}
              </div>
              {slot.seatsHeld>=max ? <strong>{slot.waiting ? "Chờ duyệt" : "Đã đủ người"}</strong> : <Link
                className="paperLink"
                href={`/dat-lich?mode=join&slot=${slot.id}&co-so=${location.slug}&kich-ban=${card.slug}`}
              >
                Vào kèo →
              </Link>}
            </div>
          </article>
        ))}
      </div>
      {!matches.length && <p>Chưa có kèo phù hợp. Bạn có thể mở kèo để tìm thêm người chơi.</p>}
      {!compact && (
        <p>
          Đi một mình hay theo nhóm nhỏ đều được. Tiệm liên hệ riêng khi ghép nhóm. Kèo đóng khi đủ chỗ hoặc trước giờ
          chơi 30 phút.
        </p>
      )}
    </section>
  );
}

export async function Guides({ slug, branch, compact = false }: { slug?: string; branch?: string; compact?: boolean }) {
  const [{ guides, reviews }, city] = await Promise.all([publicCommunity(slug), getSelectedCity()]);
  const local = guides.filter((g) => (!city || g.city === city) && (!branch || g.branch === branch));
  const ids = Array.from(new Set(local.map((g) => g.id)));
  return (
    <section className="board">
      <div className="boardHead">
        <h2>{slug ? "DM dẫn kịch bản" : "Người dẫn chuyện"}</h2>
        {compact && <Link href="/doi-ngu-dm">Đội ngũ DM ↗</Link>}
      </div>
      {!ids.length && <p>Chưa có hồ sơ DM công khai tại đây.</p>}
      <div className="tickets">
        {ids.slice(0, compact ? 3 : undefined).map((id) => {
          const scripts = local.filter((g) => g.id === id);
          const first = scripts[0];
          const feedback = reviews.filter((r) => r.dm === id && r.dmStars);
          return (
            <article className="host" key={id}>
              <header>
                {first.portrait ? <img src={first.portrait} alt="" loading="lazy" /> : <b>{first.alias.slice(0, 1)}</b>}
                <div>
                  <h3>
                    <Link href={"/doi-ngu-dm/" + id}>{first.alias} ↗</Link>
                  </h3>
                  <p>{first.style}</p>
                </div>
              </header>
              {scripts.slice(0, compact ? 1 : undefined).map((s) => (
                <div className="note" key={s.slug + s.branch}>
                  <small>
                    {s.location}
                    {s.favorite ? " · DM tủ" : ""}
                  </small>
                  <Link href={"/kich-ban/" + s.slug}>{s.title} ↗</Link>
                  {s.comment && <blockquote>“{s.comment}”</blockquote>}
                  <Link className="choose" href={`/dat-lich?dm=${id}&co-so=${s.branch}&kich-ban=${s.slug}`}>
                    Chọn DM →
                  </Link>
                </div>
              ))}
              {feedback.slice(0, compact ? 1 : 3).map((r, i) => (
                <blockquote key={i}>
                  {r.dmStars}/5 · {r.title}
                  <br />“{r.dmBody}”
                </blockquote>
              ))}
            </article>
          );
        })}
      </div>
      {slug && (
        <>
          <h2>Người chơi kể lại</h2>
          <div className="tickets">
            {reviews.map((r, i) => (
              <blockquote className="note" key={i}>
                <strong>
                  {r.stars}/5 · {r.title}
                </strong>
                <p>{r.body}</p>
              </blockquote>
            ))}
          </div>
          {!reviews.length && (
            <p>Chưa có đánh giá được đăng. Sau buổi chơi, bạn có thể đánh giá từ liên kết giữ chỗ.</p>
          )}
        </>
      )}
    </section>
  );
}
