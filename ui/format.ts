const vnd = new Intl.NumberFormat("vi-VN");

/** 229000 → "229.000đ" */
export const formatVnd = (amount: number) => `${vnd.format(amount)}đ`;

/** 5,5 → "5 người"; 5,6 → "5–6 người" */
export const formatPlayers = (min: number, max: number) => (min === max ? `${min} người` : `${min}–${max} người`);

/** How far a slot's group has gathered: 0,5 → "chưa có nhóm"; 2,5 → "đang gom 2/5"; 5,5 → "đã đủ người". */
export const formatGathering = (seatsHeld: number, playersMin: number | null) => {
  if (seatsHeld <= 0) return "chưa có nhóm";
  if (playersMin === null) return `đang gom ${seatsHeld}`;
  return seatsHeld >= playersMin ? "đã đủ người" : `đang gom ${seatsHeld}/${playersMin}`;
};

const hours = (minutes: number) => new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format(minutes / 60);

/** 240,270 → "4–4,5 giờ"; 240,240 → "4 giờ" */
export const formatDuration = (min: number, max: number) =>
  min === max ? `${hours(min)} giờ` : `${hours(min)}–${hours(max)} giờ`;

/** The shop rates difficulty out of seven stars (horror out of five): 5 → "5/7". */
export const formatDifficulty = (stars: number) => `${stars}/7`;
