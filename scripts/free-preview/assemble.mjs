import { cpSync,existsSync,mkdirSync,readFileSync,writeFileSync, readdirSync } from "node:fs";
import { resolve,dirname,join } from "node:path";
import { SEED_LOCATIONS, SEED_SCENARIOS } from "../../db/seed/data.ts";
const root=resolve(process.argv[2]||".");
if(!process.argv[2]||!root.startsWith("/private/tmp/")||readdirSync(root).some(n=>n!=="node_modules"))throw Error("Use a fresh, isolated directory with only node_modules");
const read=p=>readFileSync(join(root,p),"utf8");
function write(p,s){mkdirSync(dirname(join(root,p)),{recursive:true});writeFileSync(join(root,p),s)}
function change(p,from,to){const s=read(p);if(s.replace(from,to)===s)throw Error(p);write(p,s.replace(from,to))}
for(const p of ["app","public","ui","lib/city.ts","lib/seo.ts","lib/sentry/browser.ts","modules/content/domain/recommend.ts","contracts/content.ts","contracts/city.ts","package.json","pnpm-lock.yaml","pnpm-workspace.yaml","tsconfig.json","postcss.config.mjs","next.config.ts","scripts/prepare-illustrations.mjs","scripts/build-cloudflare.mjs"]){
 cpSync(p,join(root,p),{recursive:true,filter:n=>!/(?: [0-9]+\.|\.DS_Store|^app\/\(portal\)|^app\/api\/(?!city)|^app\/\(khach\)\/(?:dat-cho|tra-cuu)|actions\.ts|public\/(?:ca-cua-toi|staff-))/.test(n)});
}
const cards=SEED_SCENARIOS.map(({scenario:s,genres})=>({name:s.name,slug:s.slug,ageMin:s.ageMin,difficulty:s.difficulty,horror:s.horror,priceDay:s.priceDay,priceNight:s.priceNight,playersMin:s.playersMin,playersMax:s.playersMax,durationMin:s.durationMin,durationMax:s.durationMax,coverUrl:s.coverUrl,coverAlt:s.name,badge:s.badge??null,lede:s.lede,metaTitle:null,metaDescription:null,genres}));
const locations=SEED_LOCATIONS.map(({city,name,slug},i)=>({id:slug,slug,city,name,phone:null,address:"",openingHours:null,mapUrl:null,metaTitle:null,metaDescription:null,npcAvailable:slug==="hn-nguyen-chi-thanh",costumeAvailable:slug==="hn-tran-dai-nghia"||slug==="hn-nguyen-chi-thanh"}));
write("modules/seed.json",JSON.stringify({cards,locations}));
write("modules/fixtures.ts",readFileSync("scripts/free-preview/fixtures.ts.txt","utf8"));
write("modules/booking.ts",'export * from "./fixtures";');
write("modules/content.ts",'export * from "./fixtures";');
write("open-next.config.ts",'import {defineCloudflareConfig} from "@opennextjs/cloudflare";export default defineCloudflareConfig();');
write("wrangler.jsonc",JSON.stringify({name:"kbs-preview",main:"worker.ts",compatibility_date:"2026-12-11",compatibility_flags:["nodejs_compat","global_fetch_strictly_public"],workers_dev:true,preview_urls:false,hyperdrive:[{binding:"HYPERDRIVE",id:"27a2a33985694293a1e46dfbacd0005f"}],ratelimits:[{name:"TRIAL_RATE",namespace_id:"563201",simple:{limit:12,period:60}}],assets:{directory:".open-next/assets",binding:"ASSETS"}},null,2));
write("trial.ts",readFileSync("scripts/free-preview/booking.ts.txt","utf8"));
write("worker.ts",readFileSync("scripts/free-preview/worker.ts.txt","utf8"));
change("next.config.ts","const nextConfig: NextConfig = {","const nextConfig: NextConfig = { images:{unoptimized:true},");
change("app/(khach)/layout.tsx","<Header city={city} />",'<div style={{background:"#402124",color:"#fff",textAlign:"center",fontSize:13,padding:"7px 12px"}}>Bản thử · Lịch và DM minh họa · Không giữ chỗ thật</div><Header city={city} />');
change("app/(khach)/dat-lich/layout.tsx",/Chọn thành phố[^<]+/,"Chọn cơ sở, người dẫn và giờ chơi để trải nghiệm bản thử. Các ca đều là ví dụ.");
change("ui/Footer.tsx",/\s*<Link href="\/(?:tra-cuu|coc-va-huy)">[^<]+<\/Link>/g,"");
change("app/(khach)/dat-lich/BookingForm.tsx",/<h2>Để tiệm liên hệ<\/h2>[\s\S]*?<\/button>/,'<h2>Lịch bạn chọn</h2><p className={styles.note} data-recap aria-live="polite" /><p className={styles.note}>Phiếu thử dùng thông tin giả lập. Không giữ chỗ thật hay gửi tin nhắn.</p><p role="alert" className={styles.error}/><button type="submit" className={styles.submit} disabled>Đặt thử →</button>');
change("app/(khach)/dat-lich/BookingForm.tsx",/<section className=\{styles.success\}[\s\S]*?<\/section>/,'<section className={styles.success} hidden tabIndex={-1} data-trial-receipt><p className={styles.kicker} data-code/><h2/><p data-summary/><p>Phiếu minh họa, không giữ chỗ thật. Bạn có thể xem lại và hủy trong tab này trong 24 giờ.</p><p role="alert" className={styles.error}/><button type="button" className={styles.submit} data-cancel>Hủy đặt thử</button><button type="button" className={styles.submit} data-reset hidden>Đặt thử lần nữa →</button></section>');
change("app/(khach)/dat-lich/BookingForm.tsx",/\{mode && \([\s\S]*?\)\}/,'{mode && <h2>{mode==="join"?"Vào kèo":"Mở kèo"}</h2>}');
change("public/booking.js",/async function verifyBooking\(\)[\s\S]*?\n  }\n  \/\/ Navigation/,readFileSync("scripts/free-preview/submit.js.txt","utf8")+'\n  }\n  // Navigation');
change("public/booking.js",/let verification;[\s\S]*?function mount\(/,"function mount(");
change("app/(khach)/bang-xep-hang/page.tsx","Số ca đã xuất và qua giờ kết thúc tại X trong kỳ hiện tại, theo giờ Việt Nam. Khi bằng nhau, xếp theo mã hồ sơ.","Bảng minh họa cách xem số ca theo từng kỳ tại X.");
change("app/(khach)/page.tsx","ca tại X tháng này","ca minh họa");
if(existsSync(join(root,".env.local"))||existsSync(join(root,"app/(portal)"))||readdirSync(join(root,"app/api")).some(key=>key!=="city"))throw Error("Unexpected build inputs");

change("public/booking.js","pending || !time.value || !token","pending || !time.value || !count.value");
change("public/booking.js",'joining || first ? target?.id : ""','valid.length === 1 ? valid[0].id : joining || first ? target?.id : ""');
change("public/booking.js",'mode || max === min ? String(min) : ""','first && mode==="open" && max>=2 && new URLSearchParams(window.location.search).get("nguoi")==="2" ? "2" : mode || max === min ? String(min) : ""');
change("app/(khach)/dat-lich/BookingForm.tsx",/ · tiệm xác nhận chi phí/g," · minh họa");
write("ui/booking.module.css",read("ui/booking.module.css")+`
.form[hidden],.success [hidden],.error:empty,.note:empty {display:none!important}
.success{background:#1b1e23;border-top:2px dashed #d8d4ce;scroll-margin-top:115px}
.success .kicker{font-size:14px;letter-spacing:.06em;margin-bottom:18px}
.success [data-summary],.stepBody [data-recap]{color:var(--color-text);font-size:16px;line-height:1.65;border-left:3px solid var(--color-accent);padding-left:14px}
.success [data-cancel]{background:transparent;border:1px solid var(--color-border)}
@media(max-width:680px){.submit{width:100%}}
`);
