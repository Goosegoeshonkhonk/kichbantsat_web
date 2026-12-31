import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// Reuse the image encoder shipped with Next; this runs only at build time.
const require = createRequire(import.meta.url);
const sharp = createRequire(require.resolve("next/package.json"))("sharp");
const directory = path.join(root, "public/illustrations");

// Static artwork can be served responsively without a paid image-transform service.
// Keep the source untouched, including its aspect ratio and full composition.
for (const width of [480, 768, 1024, 1536]) {
  const result = await sharp(path.join(directory, "story-theatre.webp"))
    .resize({ width, withoutEnlargement: true })
    .webp({ quality: 78, effort: 5 })
    .toFile(path.join(directory, `story-theatre-${width}.webp`));
  console.info(`Theatre ${result.width}×${result.height}: ${Math.round(result.size / 1024)} KiB`);
}

// Export each portrait separately to avoid sending the whole contact sheet to a phone.
for(const [file,panels] of [["hero",1],["duo",2],["people",3]]) {
  const source=sharp(path.join(directory,file+".webp"));
  const {width,height}=await source.metadata();
  for(let i=0;i<panels;i++){
    const left=Math.ceil(i*width/panels)+2;
    const panel=source.clone().extract({left,top:0,width:Math.floor((i+1)*width/panels)-left-2,height});
    for(const size of [480,960]){
      await panel.clone().resize({width:size,withoutEnlargement:true}).webp({quality:size===480?72:82,effort:5}).toFile(path.join(directory,file+"-"+i+"-"+size+".webp"));
    }
  }
}
