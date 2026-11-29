const vnd = new Intl.NumberFormat("vi-VN");

/** 229000 → "229.000đ" */
export const formatVnd = (amount: number) => `${vnd.format(amount)}đ`;

/** 5,5 → "5 người"; 5,6 → "5–6 người" */
export const formatPlayers = (min: number, max: number) => (min === max ? `${min} người` : `${min}–${max} người`);

const hours = (minutes: number) => new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format(minutes / 60);

/** 240,270 → "4–4,5 giờ"; 240,240 → "4 giờ" */
export const formatDuration = (min: number, max: number) =>
  min === max ? `${hours(min)} giờ` : `${hours(min)}–${hours(max)} giờ`;
