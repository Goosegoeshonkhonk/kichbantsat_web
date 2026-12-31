import { presets, readEffect } from "@/contracts/effect";
import { covers } from "@/contracts/covers";
type Cover = { sceneEffect?: string | null; slug: string; coverUrl: string | null; name: string };
// Each panel is a 2:3 portrait. Crop the surrounding panels, never scale the axes independently.
const art: Record<string, [string, number, number, number]> = {
  "vu-nha-quan": ["hero", 1, 0, 38],
  "nien-luan": ["duo", 2, 0, 56],
  "100-cach-chet-cua-nguoi-yeu-cu": ["duo", 2, 1, 26],
  "thuoc-duoc-den": ["people", 3, 0, 34],
  "yandere-3": ["people", 3, 1, 34],
  "thong-bao-tim-nguoi": ["people", 3, 2, 29],
};
export function Scene({ card, animated = false, priority = false, sizes = "(max-width: 600px) 95vw, 70vw" }: { animated?: boolean; card: Cover; priority?: boolean; sizes?: string }) {
  const effect = readEffect(card.sceneEffect || "") ?? (card.slug === "nien-luan" ? presets.leaves : card.slug === "thuoc-duoc-den" ? presets.petals : card.slug === "thong-bao-tim-nguoi" ? presets.rain : presets.none);
  const bursts = Math.ceil(effect.count / 14);
  const bundled = covers.find(([key])=>card.coverUrl==="/covers/"+key+".jpg");
  const scene = card.coverUrl ? undefined : art[card.slug];
  const [file, , index, defaultFocus] = scene ?? ["", 1, 0, 40];
  const focus = bundled?.[3] ?? defaultFocus;
  const base = "/illustrations/" + (bundled?.[2] ?? file + "-" + index);
  const upload = card.coverUrl?.includes("/storage/v1/object/public/") && card.coverUrl.endsWith("/960.webp") ? card.coverUrl : null;
  const responsive = bundled || scene;
  const src = responsive ? base + "-960.webp" : card.coverUrl || "/illustrations/story-archive.webp";
  return (
    <span className="scene" aria-hidden="true">
      <picture>
        {responsive && <source media="(max-width:600px)" srcSet={base + "-480.webp"} />}
        <img
          decoding="async" src={src}
          alt=""
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          className="singleCover"
          srcSet={responsive ? base + "-480.webp 480w, " + base + "-960.webp 960w" : upload ? [480,960,1600].map(w=>upload.replace(/960\.webp$/,w+".webp")+" "+w+"w").join(", ") : undefined}
          sizes={responsive || upload ? sizes : undefined}
          style={{ objectPosition: "center " + focus + "%" }}
        />
      </picture>
      {animated && effect.kind !== "none" && <span className="weather" data-kind={effect.kind}>
        {Array.from({length:effect.count},(_,i)=><i key={i} style={{
          backgroundColor:effect.color,
          ...(effect.kind === "fireworks" ? {
            left: [74,49,86][i%bursts]+"%", top:[24,40,53][i%bursts]+"%",
            color:effect.color, rotate: Math.floor(i/bursts)*137.508+"deg",
            animationDelay: -(i%bursts+.3)*effect.seconds/bursts+"s",
            animationDuration:effect.seconds+"s", scale:String(.65+(i%5)*.14)
          } : {
          left: ((i*37+7)%101)+"%",
          animationDelay: -(effect.seconds*((i*23+11)%97)/97)+"s",
          animationDuration: (effect.seconds*(1+(i%5)*0.09))+"s",
          opacity: .38+(i%4)*.13, scale: String(.55+(i%5)*.18)})
        }}/>)}
      </span>}
    </span>
  );
}
