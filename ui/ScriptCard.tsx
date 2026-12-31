import menu from "@/contracts/menu-covers.json";
import Link from "next/link";
import type { ScenarioCard } from "@/contracts/content";
import { Scene } from "./Scene";
import { formatDuration, formatPlayers, formatVnd } from "./format";
import styles from "./script-card.module.css";

type Shelf = { key: string; name: string };

/** Genre families that share a tab colour. The shop adds genres freely, so match on words, not on a fixed list. */
const families: [tone: string, words: RegExp][] = [
  ["kinh-di", /kinh dị/i],
  ["sieu-nhien", /siêu nhiên|tâm linh|tâm lý/i],
  ["gia-tuong", /giả tưởng|hư cấu|bí ẩn|khôi phục/i],
  ["co-trang", /cổ trang|tình cảm|cảm xúc|diễn xuất/i],
  ["yeu-nuoc", /yêu nước|lịch sử|học đường|chữa lành|hài hước|giải trí/i],
];

/** The label on the card's tab: the script's own badge, then its first collection, then a genre short enough to fit. */
export function cardTag({ badge, genres }: Pick<ScenarioCard, "badge" | "genres">, shelves: Shelf[] = []) {
  const label = [badge, ...shelves.map((shelf) => shelf.name), ...genres].find((name) => name && name.length <= 14) ?? "Nhập vai";
  const shelf = shelves.find((entry) => entry.name === label);
  return { label, tone: shelf?.key ?? families.find(([, words]) => words.test(label))?.[0] ?? "pha-an" };
}

const icon = { "aria-hidden": true, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.55, strokeLinecap: "round", strokeLinejoin: "round" } as const;

export function ScriptCard({ scenario: s, shelves = [] }: { scenario: ScenarioCard; shelves?: Shelf[] }) {
  const { label, tone } = cardTag(s, shelves);
  const cover = s.coverUrl?.startsWith("/covers/") && s.coverUrl.endsWith(".jpg") && menu.some((c) => c.url === `/covers/menu/${s.slug}.webp`)
    ? { ...s, coverUrl: `/covers/menu/${s.slug}.webp` }
    : s;
  return (
    <article className={styles.card} data-testid="script-card">
      <Link data-poster="" data-tone={tone} href={"/kich-ban/" + s.slug} aria-label={"Đọc hồ sơ " + s.name}>
        <div className={styles.visual}>
          <span className={styles.tag}>{label}</span>
          <Scene card={cover} sizes="(max-width:700px) 46vw, (max-width:1000px) 30vw, 360px" />
          <div className={styles.foil} aria-hidden="true">
            <svg viewBox="0 0 200 280" preserveAspectRatio="none" fill="none" stroke="currentColor" strokeWidth=".95">
              <path d="M9 34V18Q18 18 18 9H46M154 9H182Q182 18 191 18V34M9 246V262Q18 262 18 271H46M154 271H182Q182 262 191 262V246" />
              <path fill="currentColor" d="M191 8l1 4 4 1-4 1-1 4-1-4-4-1 4-1Z" />
            </svg>
          </div>
        </div>
        <div className={styles.body}>
          <h3>{s.name}</h3>
          <div className={styles.facts}>
            <span>
              <svg {...icon}><path d="M9 12a4 4 0 1 0 0-8 4 4 0 1 0 0 8M2 20v-1q0-5 7-5t7 5v1M16 5q6 4 0 7M18 15q4 1 4 5" /></svg>
              {formatPlayers(s.playersMin, s.playersMax)}
            </span>
            <span>
              <svg {...icon}><path d="M12 21a9 9 0 1 0 0-18 9 9 0 1 0 0 18M12 7v5l4 2" /></svg>
              {formatDuration(s.durationMin, s.durationMax)}
            </span>
          </div>
        </div>
        <div className={styles.stub}>
          <strong>Từ {formatVnd(Math.min(s.priceDay, s.priceNight))}</strong>
          <svg {...icon}><path d="M5 19L18 6M7 6h11v11" /></svg>
        </div>
      </Link>
    </article>
  );
}
