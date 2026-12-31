import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import { requireRole } from "@/lib/auth/require-role";
import { listMyExportedSessions,staffAgenda,resolveBookingContact } from "@/modules/booking";
import { InstallStaffApp } from "../../PortalStatus";
import styles from "@/ui/ops.module.css";

export const metadata:Metadata={title:"Ca của tôi",robots:{index:false,follow:false}};
async function resolve(data:FormData){
 "use server";
 const principal=await requireRole("portal.enter");
 const action=data.get("decision"),id=String(data.get("bookingId"));
 if (!principal.roles.some(r=>r.role==="page_duty") || !/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id) || (action!=="confirm"&&action!=="cancel")) return;
 const ok=await resolveBookingContact(id,principal.staffId,action,true);
 redirect("/nhan-vien?cap-nhat="+(ok?"ok":"loi")+"#hang-cho");
}
const time=new Intl.DateTimeFormat("vi-VN",{weekday:"short",day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit",timeZone:"Asia/Ho_Chi_Minh"});
async function Agenda({searchParams}:PageProps<"/nhan-vien">){
 const p=await requireRole("portal.enter");
 const [{shifts,queue,duties},past,q]=await Promise.all([staffAgenda(p.staffId),listMyExportedSessions(p.staffId),searchParams]);
 return <main className={styles.main}>
 <h1>Ca của tôi</h1>
 <div className={styles.shortcuts}>
 {p.roles.some(r=>r.role!=="admin")&&<Link href="/nhan-vien/dang-ky-ca">Đăng ký ca <span>Giờ rảnh và lịch tuần →</span></Link>}
 {p.roles.some(r=>r.role==="admin")&&<Link href="/admin/xep-ca">Xếp ca <span>Quản lý lịch cả đội →</span></Link>}
 {p.roles.some(r=>r.role==="page_duty")&&<a href="#hang-cho">Cần liên hệ <span>{queue.length} yêu cầu ↓</span></a>}
 </div>
 {p.roles.some(r=>r.role==="gm")&&<section aria-label="Ca sắp tới">
 {!shifts.length&&<p>Chưa có ca sắp tới.</p>}
 {shifts.map(s=><article className={styles.shift} key={s.id}>
 <time dateTime={s.start.toISOString()}>{time.format(s.start)} · {s.branch}</time>
 <h2>{s.title ?? "Chờ chốt kịch bản"}</h2>
 <p>{s.count} người · {s.room??"Chờ phân phòng"} · {s.code??"Chưa xuất ca"}</p>
 <p>{[s.firstTime&&"Có người mới",s.npc&&"NPC",s.costume&&"Cổ trang"].filter(Boolean).join(" · ")}</p>
 {s.chat && <a href={s.chat} target="_blank" rel="noreferrer">Mở nhóm chat ↗</a>}
 </article>)}</section>}
 {p.roles.some(r=>r.role==="page_duty")&&<section id="hang-cho" className={styles.scheduleList}>
 {duties.length>0&&<section><h2>Lịch trực page</h2>{duties.map(d=><article key={d.id} className={styles.shift}><time>{d.day.split("-").reverse().join("/")} · {d.branch}</time><p>{d.windows.map(w=>w.from+"–"+w.to).join(" · ")}</p>{d.note&&<p>{d.note}</p>}</article>)}</section>}
 <h2>Cần liên hệ · {queue.length}</h2>
 {q["cap-nhat"]&&<p role="status">{q["cap-nhat"]==="ok"?"Đã cập nhật.":"Yêu cầu chưa được cập nhật. Kiểm tra lại ca và quyền của bạn."}</p>}
 {queue.map(b=><article key={b.id} className={styles.shift}>
 <time>{time.format(b.start)} · {b.branch}</time>
 <h2>{b.title}</h2><p>{b.code} · {b.players} người {b.match&&"· Ghép kèo "+b.held+"/"+b.minimum+" tối thiểu"}</p>
 <a href={b.contactChannel==="messenger"?b.phone:b.contactChannel==="email"?"mailto:"+b.phone:b.contactChannel==="zalo"?"https://zalo.me/"+b.phone:"tel:"+b.phone} rel="noreferrer">{b.name} · {b.contactChannel} · {b.phone}</a>
 <form action={resolve}><input type="hidden" name="bookingId" value={b.id}/>
 <button name="decision" value="confirm" className={styles.button} >Xác nhận lịch</button>
 <details className={styles.install}><summary>Huỷ yêu cầu</summary><button name="decision" value="cancel" className={styles.button}>Xác nhận huỷ và trả chỗ</button></details>
 </form></article>)}</section>}
 {past.length>0&&<details className={styles.install}><summary>Ca đã kết thúc</summary>
 {past.map(r=><article className={styles.scheduleItem} key={r.bookingId}><p>{time.format(r.startAt)} · {r.locationName} · {r.scenarioName} · {r.code}<br/>{r.customerName} · {r.playerCount} người · SĐT đuôi {r.phoneLast4}</p></article>)}</details>}
 <InstallStaffApp /></main>;
}
export default function Page(props:PageProps<"/nhan-vien">){return <Suspense fallback={<p>Đang tải lịch…</p>}><Agenda {...props}/></Suspense>}
