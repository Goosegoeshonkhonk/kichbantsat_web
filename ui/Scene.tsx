import { covers } from "@/contracts/covers";
type Cover = { slug: string; coverUrl: string | null; name: string };
// Each panel is a 2:3 portrait. Crop the surrounding panels, never scale the axes independently.
const art: Record<string, [string, number, number, number]> = {
  "vu-nha-quan": ["hero", 1, 0, 38],
  "nien-luan": ["duo", 2, 0, 56],
  "100-cach-chet-cua-nguoi-yeu-cu": ["duo", 2, 1, 26],
  "thuoc-duoc-den": ["people", 3, 0, 34],
  "yandere-3": ["people", 3, 1, 34],
  "thong-bao-tim-nguoi": ["people", 3, 2, 29],
};
export function Scene({ card, priority = false, sizes = "(max-width: 600px) 95vw, 70vw" }: { card: Cover; priority?: boolean; sizes?: string }) {
  const bundled = covers.find(([key])=>card.coverUrl==="/covers/"+key+".jpg");
  const scene = card.coverUrl ? undefined : art[card.slug];
  const [file, , index, defaultFocus] = scene ?? ["", 1, 0, 40];
  const focus = bundled?.[3] ?? defaultFocus;
  const base = "/illustrations/" + (bundled?.[2] ?? file + "-" + index);
  const responsive = bundled || scene;
  const src = responsive ? base + "-960.webp" : card.coverUrl || "/illustrations/story-archive.webp";
  return (
    <span className="scene" aria-hidden="true">
      <picture>
        {responsive && <source media="(max-width:600px)" srcSet={base + "-480.webp"} />}
        <img
          src={src}
          alt=""
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          className="singleCover"
          srcSet={responsive ? base + "-480.webp 480w, " + base + "-960.webp 960w" : undefined}
          sizes={responsive ? sizes : undefined}
          style={{ objectPosition: "center " + focus + "%" }}
        />
      </picture>
    </span>
  );
}
