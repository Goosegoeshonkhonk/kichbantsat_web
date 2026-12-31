import Link from "next/link";

const metrics = {
  players: { label: "Lượt người chơi", unit: "lượt chơi" },
  positive: { label: "Đánh giá tốt", unit: "đánh giá tốt" },
  count: { label: "Số ca", unit: "ca chơi" },
};
type Metric = keyof typeof metrics;

export function rankingMetric(value: unknown): Metric {
  return value === "players" || value === "positive" ? value : "count";
}

export function ranked<T extends Record<Metric, number> & {slug:string}>(rows: T[], metric: Metric) {
  return rows.filter(r => r[metric] > 0)
    .sort((a,b) => b[metric] - a[metric] || a.slug.localeCompare(b.slug, "en"));
}

export function rankLabel(value: number, metric: Metric) {
  return value.toLocaleString("vi-VN") + " " + metrics[metric].unit;
}

export function RankingTabs({ metric, period }: { metric: Metric; period?: string }) {
  return (
    <div className="rankControls">
      <nav aria-label="Xếp hạng theo">
        {(Object.keys(metrics) as Metric[]).map(key => (
          <Link key={key} aria-current={metric === key}
            href={period ? "/bang-xep-hang?ky=" + period + "&theo=" + key : "/?theo=" + key + "#xep-hang"}>
            {metrics[key].label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
