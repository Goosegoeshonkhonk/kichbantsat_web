/* eslint-disable @next/next/no-img-element */
import { preload } from "react-dom";

const src = "/illustrations/story-theatre-1536.webp";
const srcSet = [480, 768, 1024, 1536]
  .map((width) => `/illustrations/story-theatre-${width}.webp ${width}w`)
  .join(", ");
const sizes = "(max-width: 720px) calc(100vw - 48px), (max-width: 1168px) 83vw, 930px";

/** Build-time variants keep the artwork responsive in both Next and Workers. */
export function StoryTheatre() {
  preload(src, { as: "image", fetchPriority: "high", imageSrcSet: srcSet, imageSizes: sizes });

  return <img
    src={src}
    srcSet={srcSet}
    sizes={sizes}
    width={1536}
    height={1024}
    fetchPriority="high"
    decoding="async"
    alt="Sân khấu giấy mở ra từ một cuốn sách, nối những thế giới cổ trang, bí ẩn và tình cảm bằng sợi chỉ đỏ."
  />;
}
