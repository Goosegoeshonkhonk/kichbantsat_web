import Link from "next/link";
import { cache } from "react";
import { io } from "next/cache";
import { notFound } from "next/navigation";
import { z } from "zod";
import { publicPage } from "@/lib/seo";
import { publicCommunity } from "@/modules/booking";

const profile = cache(async (id: string) => {
  if (!z.uuid().safeParse(id).success) notFound();
  const { guides, reviews } = await publicCommunity(undefined, id);
  if (!guides.length) notFound();
  return { guide: guides[0], guides, reviews: reviews.filter((r) => r.dm === id && r.dmStars) };
});
type Props = PageProps<"/doi-ngu-dm/[id]">;
export async function generateMetadata({ params }: Props) {
  await io();
  const { id } = await params;
  const { guide } = await profile(id);
  return publicPage(
    "/doi-ngu-dm/" + id,
    guide.alias + " · Đội ngũ DM",
    guide.style + " · Xem các kịch bản, cơ sở và lời bình của " + guide.alias + " tại X Kịch Bản Sát.",
  );
}
export default async function Guide({ params }: Props) {
  await io();
  const { id } = await params;
  const { guide, guides, reviews } = await profile(id);
  return (
    <main className="nightPage">
      <Link href="/doi-ngu-dm">← Đội ngũ DM</Link>
      <article className="host profileIntro">
        <header>
          {guide.portrait ? (
            // eslint-disable-next-line @next/next/no-img-element -- portraits come from the media library already sized; the Worker does not resize images
            <img alt="" src={guide.portrait} />
          ) : (
            <b>{guide.alias.slice(0, 1)}</b>
          )}
          <div>
            <h1>{guide.alias}</h1>
            <p>{guide.style}</p>
          </div>
        </header>
      </article>
      <section className="board">
        <h2>Kịch bản dẫn</h2>
        <div className="tickets">
          {guides.map((s) => (
            <article className="note" key={s.slug + s.branch}>
              <small>
                {s.city} · {s.location}
                {s.favorite ? " · Kịch bản tủ" : ""}
              </small>
              <Link href={"/kich-ban/" + s.slug}>{s.title} ↗</Link>
              {s.comment && <blockquote>“{s.comment}”</blockquote>}
              <Link className="choose" href={"/dat-lich?dm=" + id + "&co-so=" + s.branch + "&kich-ban=" + s.slug}>
                Chọn DM →
              </Link>
            </article>
          ))}
        </div>
      </section>
      {reviews.length > 0 && (
        <section className="board">
          <h2>Người chơi kể lại</h2>
          <div className="tickets">
            {reviews.slice(0, 12).map((r, i) => (
              <blockquote key={i} className="note">
                <strong>
                  {r.dmStars}/5 · {r.title}
                </strong>
                {r.dmBody && <p>“{r.dmBody}”</p>}
              </blockquote>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
