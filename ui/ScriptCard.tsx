import menu from "@/contracts/menu-covers.json";
import Link from "next/link";
import type { ScenarioCard } from "@/contracts/content";
import { Scene } from "./Scene";
import { formatDuration, formatPlayers, formatVnd } from "./format";
import styles from "./home.module.css";
import { BookIcon } from "./BookIcon";

type Shelf = { key: string; name: string };
export function ScriptCard({ scenario: s, shelves = [] }: { scenario: ScenarioCard; shelves?: Shelf[] }) {
  const tag = [s.badge, ...shelves.map(t=>t.name), ...s.genres].find(t=>t && t.length<=14);
  return <article className={styles.card} data-testid="script-card">
    <Link data-poster="" href={"/kich-ban/"+s.slug} aria-label={"Đọc hồ sơ "+s.name}>
      <Scene card={s.coverUrl?.startsWith("/covers/") && s.coverUrl.endsWith(".jpg") && menu.some(c=>c.url===`/covers/menu/${s.slug}.webp`) ? {...s,coverUrl:`/covers/menu/${s.slug}.webp`} : s} sizes="(max-width:700px) 46vw, (max-width:1000px) 30vw, 360px"/>
      {tag && <span className="caseRibbon">{tag}</span>}
      <span className={styles.book}><BookIcon/></span>
      <div className={styles.caption}>
        <h3>{s.name}</h3>
        <div>{formatPlayers(s.playersMin,s.playersMax)} · {formatDuration(s.durationMin,s.durationMax)}</div>
        <strong>Từ {formatVnd(Math.min(s.priceDay,s.priceNight))}</strong>
      </div>
    </Link>
  </article>;
}
