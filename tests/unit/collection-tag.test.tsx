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
  it("keeps only one compact ribbon", () => {
    const html = renderToStaticMarkup(
      <ScriptCard scenario={scenario} shelves={[{ key: "moi", name: "Mới ra" }, { key: "hot", name: "Đang hot" }]} />,
    );
    expect(html).toContain('class="caseRibbon">Mới ra');
    expect(html).not.toContain("Đang hot");
  });

  it("shows no collection tag on a script outside the collections", () => {
    expect(renderToStaticMarkup(<ScriptCard scenario={scenario} />)).not.toContain("data-shelf");
  });

  it("links directly to the selected story", () => {
    const html = renderToStaticMarkup(<Spotlight shelves={[{key:"moi",name:"Mới ra",items:[scenario]}]} />);
    expect(html).toContain('href="/kich-ban/nien-luan"');
    expect(html).toContain('Đọc hồ sơ');
  });
});
