import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { ScriptCard } from "@/ui/ScriptCard";
import { Spotlight } from "@/ui/Spotlight";

const scenario = {
  slug: "nien-luan",
  name: "Niên Luân",
  lede: null,
  badge: null,
  coverUrl: null,
  priceDay: 200000,
  priceNight: 250000,
  playersMin: 5,
  playersMax: 6,
  durationMin: 180,
  durationMax: 240,
  genres: ["Kinh dị"],
};

describe("collection tags", () => {
  it("labels a script card with each collection it is in, keyed for its own colour", () => {
    const html = renderToStaticMarkup(
      <ScriptCard scenario={scenario} shelves={[{ key: "moi", name: "Mới ra" }, { key: "hot", name: "Đang hot" }]} />,
    );
    expect(html).toContain('data-shelf="moi"');
    expect(html).toMatch(/data-shelf="hot"[^>]*>Đang hot</);
  });

  it("shows no collection tag on a script outside the collections", () => {
    expect(renderToStaticMarkup(<ScriptCard scenario={scenario} />)).not.toContain("data-shelf");
  });

  it("tags the stage title with its collection", () => {
    const html = renderToStaticMarkup(
      <Spotlight shelves={[{ key: "hot", name: "Đang hot", items: [{ slug: "nien-luan", name: "Niên Luân", coverUrl: null }] }]} />,
    );
    expect(html).toMatch(/class="heroTitle"[\s\S]*data-shelf="hot"[^>]*>Đang hot</);
  });
});
