import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { cardTag, ScriptCard } from "@/ui/ScriptCard";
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
  it("names the first collection on the card's tab, in that collection's colour", () => {
    const html = renderToStaticMarkup(
      <ScriptCard scenario={scenario} shelves={[{ key: "moi", name: "Mới ra" }, { key: "hot", name: "Đang hot" }]} />,
    );
    expect(html).toContain('data-tone="moi"');
    expect(html).toContain(">Mới ra<");
    expect(html).not.toContain("Đang hot");
    expect(html).not.toContain("caseRibbon");
  });

  it("falls back to the genre, coloured by its family", () => {
    const tag = (...genres: string[]) => cardTag({ badge: null, genres });
    expect(tag("Kinh dị tâm lý")).toEqual({ label: "Kinh dị tâm lý", tone: "kinh-di" });
    expect(tag("Tâm linh nhẹ")).toEqual({ label: "Tâm linh nhẹ", tone: "sieu-nhien" });
    expect(tag("Hư cấu")).toEqual({ label: "Hư cấu", tone: "gia-tuong" });
    expect(tag("Tình cảm")).toEqual({ label: "Tình cảm", tone: "co-trang" });
    expect(tag("Hài hước")).toEqual({ label: "Hài hước", tone: "yeu-nuoc" });
    expect(tag("Thuần phá án")).toEqual({ label: "Thuần phá án", tone: "pha-an" });
    // Too long for the tab: the next genre that fits is used, and no genre at all still gets a tab.
    expect(tag("Khôi phục câu chuyện", "Cổ trang")).toEqual({ label: "Cổ trang", tone: "co-trang" });
    expect(tag()).toEqual({ label: "Nhập vai", tone: "pha-an" });
  });

  it("puts the name, group size, length and lowest price on the ticket", () => {
    const html = renderToStaticMarkup(<ScriptCard scenario={scenario} />);
    expect(html).toContain('href="/kich-ban/nien-luan"');
    for (const text of ["Niên Luân", "5–6 người", "3–4 giờ", "Từ 200.000đ"]) expect(html).toContain(text);
  });

  it("links directly to the selected story", () => {
    const html = renderToStaticMarkup(<Spotlight shelves={[{key:"moi",name:"Mới ra",items:[scenario]}]} />);
    expect(html).toContain('href="/kich-ban/nien-luan"');
    expect(html).toContain('Đọc hồ sơ');
  });
});
