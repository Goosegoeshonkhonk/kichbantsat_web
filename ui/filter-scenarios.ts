import type { ScenarioCard } from "@/contracts/content";

export type ScenarioFilters = {
  query?: string;
  genre?: string;
  duration?: "short" | "medium" | "long";
  price?: "200" | "240" | "280";
  players?: "5" | "6";
};

function normalize(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLocaleLowerCase("vi");
}

export function filterScenarios(scenarios: ScenarioCard[], filters: ScenarioFilters): ScenarioCard[] {
  const query = normalize(filters.query?.trim() ?? "");
  return scenarios.filter((scenario) => {
    if (query && !normalize([scenario.name, scenario.lede ?? "", ...scenario.genres].join(" ")).includes(query)) return false;
    if (filters.genre && !scenario.genres.includes(filters.genre)) return false;
    if (filters.players && !(scenario.playersMin <= Number(filters.players) && Number(filters.players) <= scenario.playersMax)) return false;

    const durationMin = scenario.durationMin;
    const durationMax = scenario.durationMax;
    if (filters.duration === "short" && durationMax > 210) return false;
    if (filters.duration === "medium" && (durationMax <= 210 || durationMin > 240)) return false;
    if (filters.duration === "long" && durationMax < 240) return false;

    const startingPrice = Math.min(scenario.priceDay, scenario.priceNight);
    if (filters.price && startingPrice > Number(filters.price) * 1000) return false;
    return true;
  });
}
