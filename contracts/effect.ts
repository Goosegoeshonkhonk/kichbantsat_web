export const presets = {
  rain: { kind: "rain", color: "#b4def7", count: 30, seconds: 1.4 },
  petals: { kind: "petals", color: "#ff9299", count: 16, seconds: 8 },
  leaves: { kind: "leaves", color: "#cf372f", count: 14, seconds: 7 },
  snow: { kind: "snow", color: "#edf7ff", count: 34, seconds: 10 },
  fireworks: { kind: "fireworks", color: "#ffd485", count: 36, seconds: 5 },
  none: { kind: "none", color: "#ffffff", count: 1, seconds: 5 },
} as const;
export function readEffect(value: string) {
  if (!value || value.length > 2048) return null;
  try {
    const v = JSON.parse(value);
    if (Object.keys(v).sort().join() !== "color,count,kind,seconds" ||
        typeof v.kind !== "string" || !Object.hasOwn(presets,v.kind) ||
        typeof v.color !== "string" || !/^#[0-9a-f]{6}$/i.test(v.color) ||
        !Number.isInteger(v.count) || v.count < 1 || v.count > 40 ||
        !Number.isFinite(v.seconds) || v.seconds < 1 || v.seconds > 18) return null;
    return {kind:String(v.kind),color:String(v.color),count:Number(v.count),seconds:Number(v.seconds)};
  } catch { return null; }
}
