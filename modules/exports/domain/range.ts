export type DateRangeResult = { ok: true; from: Date; toExclusive: Date } | { ok: false; error: string };

export function parseExportRange(fromDate: string, toDate: string): DateRangeResult {
  const isDay = (value: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const parsed = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
  };
  if (!isDay(fromDate) || !isDay(toDate)) return { ok: false, error: "Ngày cần theo định dạng YYYY-MM-DD." };
  const fromUtc = new Date(`${fromDate}T00:00:00Z`);
  const toUtc = new Date(`${toDate}T00:00:00Z`);
  const dayCount = (toUtc.getTime() - fromUtc.getTime()) / 86_400_000;
  if (dayCount < 0) return { ok: false, error: "Ngày kết thúc phải từ ngày bắt đầu trở đi." };
  if (dayCount > 91) return { ok: false, error: "Mỗi lần chỉ xuất tối đa 92 ngày." };
  const from = new Date(`${fromDate}T00:00:00+07:00`);
  const toExclusive = new Date(`${toDate}T00:00:00+07:00`);
  toExclusive.setUTCDate(toExclusive.getUTCDate() + 1);
  return { ok: true, from, toExclusive };
}
