export type WindowTime = { from: string; to: string };
export const periods = [
  { name: "Sáng", from: "08:00", to: "12:00" },
  { name: "Chiều", from: "12:00", to: "18:00" },
  { name: "Tối", from: "18:00", to: "23:59" },
];
export function vietnam(date: Date) {
  return new Date(date.getTime() + 7 * 3600000).toISOString().slice(0, 16);
}
export function addDay(day: string, count: number) {
  return new Date(Date.parse(day + "T00:00Z") + count * 86400000).toISOString().slice(0, 10);
}
export function weekStart(day: string) {
  return addDay(day, -((new Date(day + "T00:00Z").getUTCDay() + 6) % 7));
}
export function coversTime(times: WindowTime[], from: string, to: string) {
  let cursor = from;
  for (const t of times) {
    if (t.from <= cursor && t.to > cursor) cursor = t.to;
  }
  return from < to && cursor >= to;
}
export function endClock(w: WindowTime) {
  return w.to < w.from ? String(Number(w.to.slice(0, 2)) + 24) + w.to.slice(2) : w.to;
}
export function availableFor(times: WindowTime[], start: string, end: string, next: WindowTime[] = []) {
  const overnight = start.slice(0, 10) !== end.slice(0, 10);
  const extended = times.map((w) => ({ ...w, to: endClock(w) }));
  if (!overnight) return coversTime(extended, start.slice(11), end.slice(11));
  if (addDay(start.slice(0, 10), 1) !== end.slice(0, 10)) return false;
  const nextClock = (t: string) => String(24 + Number(t.slice(0, 2))) + t.slice(2);
  return coversTime(
    [...extended, ...next.map((w) => ({ from: nextClock(w.from), to: nextClock(w.to) }))],
    start.slice(11),
    nextClock(end.slice(11)),
  );
}
export function overlaps(a: WindowTime, b: WindowTime) {
  return a.from < endClock(b) && endClock(a) > b.from;
}
export type CalendarEdit = {
  roleId: string;
  kind: "free" | "duty";
  days: { day: string; revision: number }[];
  windows: WindowTime[];
  note: string;
};
