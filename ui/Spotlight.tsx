import Link from "next/link";
import { CollectionTag } from "./CollectionTag";
import { Scene } from "./Scene";

type Card = { name: string; slug: string; coverUrl: string | null };
type Shelf = { key: string; name: string; items: Card[] };
export function Spotlight({ shelves: all, featured }: { shelves: Shelf[]; featured?: Card }) {
  const shelves = all.map((s) => ({ ...s, items: s.items.slice(0, 5) }));
  const first = shelves.findIndex((s) => s.items.length > 0);
  return (
    <section className="stage" aria-labelledby="theatre-title" data-paused="false">
      <div className="letter">
        <h1 id="theatre-title">
          Hôm nay,
          <br /> <em>bạn muốn là ai?</em>
        </h1>
        {first >= 0 && (
          <button aria-label="Tạm dừng" type="button" hidden>
            Ⅱ
          </button>
        )}
      </div>
      {first < 0 && (
        <div className="backdropArt">
          <Scene card={featured ?? { name: "", slug: "", coverUrl: "/illustrations/story-theatre.webp" }} priority />
        </div>
      )}
      <div className="shelves">
        {shelves.map((s, i) => {
          const card = s.items[0];
          const url = card ? "/kich-ban?bo=" + s.key : s.key === "de" ? "/huong-dan-tan-thu" : "/kich-ban";
          return (
            <div className="shelf" key={s.key} data-active={i === first} data-count={s.items.length}>
              {s.items.map((item, j) => (
                <div key={item.slug} data-frame={j} hidden={j !== 0}>
                  <div className="backdropArt">
                    <Scene card={item} animated priority={i === first && j === 0} />
                  </div>
                  <Link className="heroTitle" href={"/kich-ban/" + item.slug}>
                    <strong>{item.name}</strong>
                    <CollectionTag shelf={s.key}>{s.name}</CollectionTag> Đọc hồ sơ →
                  </Link>
                </div>
              ))}
              <Link className="shelfLabel" href={url}>
                <small>0{i + 1}</small>
                <strong>{s.name}</strong>
                {s.items.map((item, j) => (
                  <span key={item.slug} hidden={j !== 0} data-caption={j} className="mobileTitle">
                    {item.name} →
                  </span>
                ))}
                {!card && (
                  <span className="mobileTitle">
                    {s.key === "de" ? "Hướng dẫn tân thủ" : "Đang cập nhật · Kho hồ sơ"} →
                  </span>
                )}
              </Link>
            </div>
          );
        })}
      </div>
      {first < 0 && featured && (
        <Link className="heroTitle" href={"/kich-ban/" + featured.slug}>
          <strong>{featured.name}</strong> Đọc hồ sơ →
        </Link>
      )}
    </section>
  );
}
