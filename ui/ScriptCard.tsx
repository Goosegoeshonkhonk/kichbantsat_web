import Link from "next/link";
import { OptimizedImage } from "@/ui/OptimizedImage";
import type { ScenarioCard } from "@/contracts/content";
import { CollectionTag } from "./CollectionTag";
import { formatDuration, formatPlayers, formatVnd } from "./format";
import styles from "./home.module.css";

type Shelf = { key: string; name: string };

export function ScriptCard({ scenario: s, shelves = [] }: { scenario: ScenarioCard; shelves?: Shelf[] }) {
  const href = `/kich-ban/${s.slug}`;
  return (
    <article className={`${styles.card} surface-paper`} data-testid="script-card">
      <Link href={href} className={styles.cover} aria-label={`Khám phá kịch bản ${s.name}`}>
        {s.coverUrl && <OptimizedImage src={s.coverUrl} alt={s.coverAlt || `Bìa ${s.name}`} width={360} height={450} sizes="(max-width: 720px) 96px, 126px" />}
      </Link>
      <div>
        <div className={styles.tags}>{s.genres.slice(0, 2).join(" · ")}</div>
        {shelves.length > 0 && (
          <div className="collectionTags">
            {shelves.map((shelf) => (
              <CollectionTag key={shelf.key} shelf={shelf.key}>
                {shelf.name}
              </CollectionTag>
            ))}
          </div>
        )}
        {s.badge && <div className={styles.badge}>{s.badge}</div>}
        <h3>
          <Link href={href}>{s.name}</Link>
        </h3>
        {s.lede && <p className={styles.lede}>{s.lede}</p>}
        <div className={styles.facts}>
          <span>{formatPlayers(s.playersMin, s.playersMax)}</span>
          <span>{formatDuration(s.durationMin, s.durationMax)}</span>
          <span className={styles.price}>Từ {formatVnd(Math.min(s.priceDay,s.priceNight))}</span>
        </div>
        <Link href={href} className={styles.read} aria-label={`Đọc hồ sơ ${s.name}`}>
          Đọc hồ sơ <span aria-hidden="true">→</span>
        </Link>
      </div>
    </article>
  );
}
