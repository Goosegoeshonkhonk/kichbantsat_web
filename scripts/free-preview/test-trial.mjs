// The trial Worker's address (https://kbs-preview.<subdomain>.workers.dev) is kept out of the repo.
const previewUrl = process.env.KBS_PREVIEW_URL; if (!previewUrl) throw new Error("Set KBS_PREVIEW_URL to the kbs-preview Worker address");
// Opt-in, deployed preview only. Creates and cancels two synthetic bookings in kbs-dev.
import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
if(process.env.KBS_TRIAL_WRITE !== "yes") throw new Error("Set KBS_TRIAL_WRITE=yes to run the preview write checks.");
async function mobile(){
const browser=await chromium.launch();
const page=await browser.newPage({baseURL:previewUrl,viewport:{width:390,height:844}});
page.setDefaultTimeout(18000);
page.on("pageerror",e=>console.log("pageerror",e.message.slice(0,100)));
page.on("response",r=>{if(r.url().endsWith("/api/booking")) console.log("trial",r.status())});
try{
await page.goto('/dat-lich?mode=open&co-so=hn-tran-dai-nghia&kich-ban=nien-luan&dm=00000000-0000-4000-8000-000000000000&nguoi=2');
const recap=page.locator("[data-recap]");
await recap.filter({hasText:/Niên Luân/}).waitFor();
console.log(await recap.innerText());
assert.match(await recap.innerText(),/2 người.*DM An/);
assert.equal(await page.locator('[name=phone],[name=name]').count(),0);
const submit=page.locator("[data-booking] button[type=submit]");
const receipt=page.locator("[data-trial-receipt]");
const code=receipt.locator("[data-code]");
async function request(action){
 const [r]=await Promise.all([page.waitForResponse(r=>r.url().endsWith("/api/booking")),action()]);
 if(!r.ok()){console.log("response error", (await r.text()).slice(0,80));throw Error("trial failed")}
 return r;
}
await request(()=>submit.click());
await receipt.waitFor();
const first=await code.innerText();
assert.match(first,/TRY-/);
console.log(await receipt.innerText(),"width",await page.evaluate(()=>document.documentElement.scrollWidth));
try{
 await request(()=>page.reload());
 await receipt.waitFor();
 assert.equal(await code.innerText(),first);
 console.log("reload matched");
}finally{
 if(await receipt.locator("[data-cancel]").isVisible()){
 await request(()=>receipt.locator("[data-cancel]").click());
 await receipt.getByText("Đã hủy phiếu thử").waitFor();
 console.log("cancelled",first);
 }
}
await receipt.locator("[data-reset]").click();
assert.ok(await submit.isVisible());
} finally {await browser.close()}
}
async function duplicate(){
const browser=await chromium.launch();
try{
 const p=await browser.newPage({baseURL:previewUrl,viewport:{width:1440,height:900}});
 await p.goto("/ghep-keo");
 await p.locator(".ticket .stub a").first().click();
 await p.locator('[data-recap]').filter({hasText:/người/}).waitFor();
 const result=await p.evaluate(async ()=>{
  const form=document.querySelector("[data-booking] form");
  const data=JSON.parse(form.dataset.options);
  const slot=data.slots.find(s=>s.id===form.elements.slotId.value);
  const key=crypto.randomUUID();
  async function send(action,count=1){
   const r=await fetch("/api/booking",{method:"POST",headers:{"content-type":"application/json","x-kbs-form":"trial"},body:JSON.stringify({key,action,slot:slot.id,start:slot.startAt,mode:"join",dm:"",npc:false,costume:false,count})});
   return {status:r.status,...await r.json()}
  }
  const full=await send("book",slot.seatsMax+1);
  const [a,b]=await Promise.all([send("book"),send("book")]);
  const cancel=await send("cancel");
  return {full,a,b,cancel};
 });
 console.log(result);assert.equal(result.full.status,422);assert.deepEqual([result.a.status,result.b.status].sort(),[200,201]); assert.equal(result.a.code,result.b.code);assert.equal(result.cancel.cancelled,true)
}finally{await browser.close()}
}
await mobile();
await duplicate();
