import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { renderContentBlocks } from "@/ui/ContentBlocks";

describe("public content blocks", () => {
  it("renders only the supported text structures", () => {
    const html = renderToStaticMarkup(<>{renderContentBlocks([
      { type: "heading", text: "Câu chuyện" },
      { type: "paragraph", text: "Nội dung đã được tiệm xác nhận." },
      { type: "quote", text: "Một trích dẫn." },
      { type: "list", items: ["Một", "Hai"] },
      { type: "image", text: "https://unsafe.example/image" },
    ])}</>);

    expect(html).toContain("<h2>Câu chuyện</h2>");
    expect(html).toContain("<p>Nội dung đã được tiệm xác nhận.</p>");
    expect(html).toContain("<blockquote>Một trích dẫn.</blockquote>");
    expect(html).toContain("<li>Một</li>");
    expect(html).not.toContain("unsafe.example");
  });
});
