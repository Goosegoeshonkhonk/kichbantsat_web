/** Spec BR-01a: any group from 1 to the script's maximum may book; below the minimum the shop matches them with others. */
export function isPlayerCountSupported(count: number, max: number) {
  return Number.isInteger(count) && count >= 1 && count <= max;
}

export function isDurationSupported(slotMinutes: number, scenarioMinutes: number) {
  return Number.isFinite(slotMinutes) && slotMinutes >= scenarioMinutes && scenarioMinutes > 0;
}

export function parseVietnamLocalDateTime(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const date = new Date(`${value}:00+07:00`);
  if (Number.isNaN(date.getTime())) return null;
  const [ymd, hm] = value.split("T");
  const [year, month, day] = ymd.split("-").map(Number);
  const [hour, minute] = hm.split(":").map(Number);
  const vn = new Date(date.getTime() + 7 * 60 * 60 * 1000);
  if (vn.getUTCFullYear() !== year || vn.getUTCMonth() + 1 !== month || vn.getUTCDate() !== day || vn.getUTCHours() !== hour || vn.getUTCMinutes() !== minute) return null;
  return date;
}
