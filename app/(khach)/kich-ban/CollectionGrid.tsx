import { BookIcon } from "@/ui/BookIcon";
import Link from "next/link";
import type { ScenarioCard } from "@/contracts/content";
import { Scene } from "@/ui/Scene";
import { formatDuration, formatPlayers } from "@/ui/format";
import styles from "./collection.module.css";

type Entry = ScenarioCard & { reason?: string | null };
type Shelf = { key: string; name: string; items: Entry[] };

export function CollectionGrid({ shelf, collections, scenarios, branch }: {
  shelf: Shelf;
  collections: Shelf[];
  scenarios: ScenarioCard[];
  branch?: string;
}) {
  const seen = new Set(shelf.items.map(c => c.slug));
  const sections = [shelf];
  // Fill short rows with separately labelled picks, never with invented new/hot entries.
  for (const other of collections) {
    if (other === shelf || seen.size >= 4) continue;
    const items = other.items.filter(c => !seen.has(c.slug));
    if (items.length) sections.push({ ...other, items });
    items.forEach(c => seen.add(c.slug));
  }
  const more = scenarios.filter(c => !seen.has(c.slug));
  if (more.length) sections.push({ key: "other", name: "Khám phá thêm", items: more.slice(0, 8) });
  const library = "/kich-ban" + (branch ? "?co-so=" + encodeURIComponent(branch) : "");
  const pairs = sections.length >= 2 && sections.slice(0, 2).every(s => s.items.length === 2);
  return (
    <main className={styles.page}>
      <nav className={styles.tabs} aria-label="Bộ sưu tập">
        {collections.map(({ key, name }) => (
          <Link key={key} href={library + (branch ? "&" : "?") + "bo=" + key} aria-current={shelf.key === key ? "page" : undefined}>
            {name}
          </Link>
        ))}
        <Link href={library}>Kho kịch bản ↗</Link>
      </nav>
      <div className={styles.wall} data-pairs={pairs}>
        {sections.map(({ name, key, items }, index) => {
          const Title = index ? "h2" : "h1";
          return (
            <section key={key} aria-label={name} className={styles.group} data-set={key}>
              <div className={styles.head}>
                <Title>{name}</Title>
                {key === "hot" && <small>Tiệm tuyển chọn</small>}
              </div>
              {!items.length && <p>Chưa có hồ sơ tại đây.</p>}
              <div className={styles.grid}>
                {items.map((item, i) => (
                  <Link key={item.slug} href={"/kich-ban/" + item.slug} className={styles.card}
                    aria-label={"Đọc hồ sơ " + item.name} data-poster="" prefetch={false}>
                    <div className={styles.print}>
                      <Scene card={item} priority={!index && !i} sizes="(max-width: 639px) 46vw, (max-width: 939px) 30vw, (max-width: 1440px) 22vw, 316px"/>
                      <span className="caseRibbon">{item.genres[0] || "Nhập vai"}</span>
                      <div className={styles.caption}>
                        <h3>{item.name}</h3>
                        <div className={styles.facts}>
                          <span>{formatPlayers(item.playersMin, item.playersMax)}</span>
                          <span>{formatDuration(item.durationMin, item.durationMax)}</span>
                        </div>
                        <div className={styles.reveal}>
                          <div>

                            <b><span className="readCase"><BookIcon/> Đọc hồ sơ</span></b>
                          </div>
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          );
        })}
      </div>
      {shelf.key==="de" && <Link className="redLink" href="/tu-van">Gợi ý kịch bản</Link>}
    </main>
  );
}
