import type { ReactNode } from "react";

export type SafeContentBlock = { type: string; text?: string; items?: string[] };

export function renderContentBlocks(blocks: SafeContentBlock[]): ReactNode[] {
  return blocks.flatMap((block, index) => {
    const key = `${block.type}-${index}`;
    const text = typeof block.text === "string" ? block.text : "";
    switch (block.type) {
      case "heading": return text ? [<h2 key={key}>{text}</h2>] : [];
      case "quote": return text ? [<blockquote key={key}>{text}</blockquote>] : [];
      case "list": {
        const items = Array.isArray(block.items) ? block.items.filter((item): item is string => typeof item === "string" && item.trim().length > 0) : [];
        return items.length ? [<ul key={key}>{items.map((item, itemIndex) => <li key={`${key}-${itemIndex}`}>{item}</li>)}</ul>] : [];
      }
      case "paragraph": return text ? [<p key={key}>{text}</p>] : [];
      default: return [];
    }
  });
}
