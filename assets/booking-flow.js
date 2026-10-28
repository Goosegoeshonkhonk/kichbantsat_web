/* The view on screen: views are shown by CSS, not the hidden attribute. */
function visibleView(root){return root?[...root.querySelectorAll('.view')].find(v=>v.getClientRects().length)||null:null}
/* Booking flow refinements (critiques 2026-10-18): stepwise booking, reachable mobile nav, staff availability lock and team overview. */

/* ---------- Demo "today" is T6 17/10, clock S.clock ---------- */
const TODAY_DAY='T6 17/10';
function slotPast(s){const di=DAYS.indexOf(s.day),ti=DAYS.indexOf(TODAY_DAY);return di>=0&&(di<ti||(di===ti&&s.t.padStart(5,'0')<=S.clock.padStart(5,'0')))}
const fitBeforeFlow=fit;
fit=function(s,n){if(slotPast(s))return{ok:false,txt:'Đã qua giờ',cls:'gray',void:true};return fitBeforeFlow(s,n)};
function markToday(){document.querySelectorAll('.chips.days button').forEach(b=>{if(b.textContent.trim()===TODAY_DAY)b.innerHTML=`Hôm nay · ${TODAY_DAY.slice(3)}`})}

/* ---------- Generic booking: group and date first, then scripts with their open times ---------- */
let bookingQuery='';
const fold=t=>t.normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLocaleLowerCase('vi');
let bookingDayPicked=false;
document.addEventListener('click',e=>{const b=e.target.closest('#v-booking .chips.days button');if(b&&!b.disabled){bookingDayPicked=true}},true);

function bookingCard(c,times){const name=escapeText(c.name);
  return `<article class="bk-card"><button type="button" class="bk-cover" onclick="openDetail('${c.id}')" aria-label="Đọc hồ sơ ${name}"><img src="${COVERS[c.id]}" alt="" loading="lazy" width="120" height="150"></button>
  <div class="bk-body"><h3>${name}</h3><p class="bk-meta">${pplTxt(c)} · ${durTxt(c)} · từ ${Math.round(c.priceDay/1000)}k/người</p>
  <div class="bk-times" role="group" aria-label="Giờ còn chỗ, ${name}">${times.map(s=>{const nr=near(s,S.n),f=fit(s,S.n);return `<button type="button" class="bk-time ${nr?'near':''}" onclick="holdFromList('${c.id}','${s.id}')"><b>${s.t}</b><span>${nr?'Sắp đủ · còn '+remaining(s):f.txt}</span></button>`}).join('')}</div></div></article>`}
renderBooking=function(){
  const daysEl=document.querySelector('#v-booking .chips.days');
  if(!bookingDayPicked&&daysEl)daysEl.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed','false'));
  $('bs2-wait').hidden=bookingDayPicked;$('bs2-body').hidden=!bookingDayPicked;
  $('w-count').textContent=S.wish.size||'';
  $('wishlist').innerHTML=[...S.wish].map(id=>{const c=SCN[id],b=bestFor(id);return `<div class="wishitem"><div><b>${c.name}</b><small>${b.ok?`${b.s.day} ${b.s.t} · ${vnd(priceAt(b.s))}/người`:b.txt}</small></div><button class="btn" style="min-height:44px" onclick="openDetail('${id}'${b.s?",'"+b.s.id+"'":',null'},${b.ok})">Xem</button></div>`}).join('')||'<p class="dim" style="padding:6px 0">Chưa có.</p>';
  if(!bookingDayPicked)return;
  const q=fold(bookingQuery.trim());
  const list=Object.values(SCN).filter(c=>!c.hidden&&(!q||fold(c.name).includes(q))).map(c=>({c,times:matchSlots(c.id).filter(s=>fit(s,S.n).ok).sort((a,b)=>a.t.localeCompare(b.t))}));
  const open=list.filter(x=>x.times.length),none=list.filter(x=>!x.times.length);
  $('l-count').innerHTML=`${open.length} kịch bản còn giờ cho ${S.n} người ${S.mode==='team'?'nguyên team':'ghép lẻ'} · ${S.day===TODAY_DAY?'hôm nay':S.day}${q?` · tìm “${escapeText(bookingQuery.trim())}”`:''}. Chọn giờ để điền thông tin luôn.`+(S.mode==='team'&&!open.length&&S.n<minNow()?` Chưa đủ ${minNow()} người? <a href="#" onclick="setMode('join');return false">Ghép lẻ</a>.`:'');
  $('l-cards').innerHTML=open.map(x=>bookingCard(x.c,x.times)).join('')
    +(none.length?`<details class="bk-none"><summary>${none.length} kịch bản chưa có giờ hợp ${S.day===TODAY_DAY?'hôm nay':S.day}</summary><ul>${none.map(x=>`<li><button type="button" onclick="openDetail('${x.c.id}')">${escapeText(x.c.name)}</button></li>`).join('')}</ul></details>`:'')
    ||`<div class="book-empty"><p>Không có kịch bản nào tên “${escapeText(bookingQuery.trim())}”.</p><button class="btn" onclick="bookingQuery='';$('l-search').value='';renderBooking()">Xoá tìm kiếm</button></div>`;
};
/* A time picked from the list already answers group, date and time: go straight to contact details. */
let bookFrom='detail';
function holdFromList(id,slotId){bookFrom='booking';openDetail(id,slotId,true);S.slot=slotId;renderDetail(false);goStep(2)}
const startBookingBeforeFlow=startBooking;
startBooking=function(id){bookFrom='detail';startBookingBeforeFlow(id)};
function syncBookBack(){const b=document.querySelector('#v-book .book-back button');if(!b)return;
  if(bookFrom==='booking'){b.textContent='← Quay lại danh sách lịch';b.onclick=()=>go('booking')}else{b.textContent='← Quay lại giới thiệu kịch bản';b.onclick=()=>openDetail(S.scenario)}}

/* Groups with no seat left (or already started) are not offered as a way in. */
renderGather=function(){document.querySelectorAll('.gather-list').forEach(el=>{const scope=el.dataset.scope;const g=S.slots.filter(s=>s.mode==='join'&&!isCa(s)&&!slotPast(s)&&people(s)>0&&remaining(s)>0&&(scope!=='scenario'||s.sc===S.scenario));
  const compact=el.dataset.compact;el.innerHTML=g.slice(0,compact?3:9).map(s=>`<div class="gather" style="${compact?'padding:8px 0':''}"><div><b style="font-size:${compact?'14px':'15px'}">${sc(s).name}</b><small>${s.day===TODAY_DAY?'Hôm nay':s.day.slice(0,2)} ${s.t} · còn ${remaining(s)} chỗ</small></div><button class="btn quiet gather-join" onclick="S.mode='join';S.modeManual=true;openDetail('${s.sc}','${s.id}',true)">Vào nhóm</button></div>`).join('')||'<p class="dim" style="padding:6px 0">Chưa có nhóm nào còn chỗ.</p>'})};

/* ---------- Explore: only genres that have scripts, six visible ---------- */
const MAIN_GENRES=['Vui vẻ','Phá án','Kinh dị','Nhập vai','Tình cảm','Cổ trang Nhật Bản','Cổ trang Trung Quốc','Tâm linh Nhật Bản','Tâm linh Trung Quốc'];
const GENRE_VISIBLE=6;
let moreGenres=false;
renderList=function(){
  const vis=Object.values(SCN).filter(c=>!c.hidden);const count=g=>vis.filter(c=>c.tags.includes(g)).length;
  const all=[...new Set([...MAIN_GENRES,...GENRES,...vis.flatMap(c=>c.tags||[])])].filter(g=>count(g)>0).sort((a,b)=>count(b)-count(a)||(MAIN_GENRES.indexOf(a)+1||99)-(MAIN_GENRES.indexOf(b)+1||99));
  const head=all.slice(0,GENRE_VISIBLE),rest=all.slice(GENRE_VISIBLE);
  const activeRest=[...archiveGenres].some(g=>rest.includes(g));const showRest=moreGenres||activeRest;
  const chip=g=>`<button aria-pressed="${archiveGenres.has(g)}" onclick="archiveGenres.clear();archiveGenres.add('${g}');renderList()">${g} <span class="genre-n">${count(g)}</span></button>`;
  $('archive-filters').innerHTML=`<button aria-pressed="${!archiveGenres.size}" onclick="archiveGenres.clear();renderList()">Tất cả <span class="genre-n">${vis.length}</span></button>`+head.map(chip).join('')+(rest.length&&!activeRest?`<button class="genre-more" aria-expanded="${showRest}" onclick="moreGenres=!moreGenres;renderList()">${showRest?'Ẩn bớt':'Thêm '+rest.length+' thể loại'}</button>`:'')+(showRest?rest.map(chip).join(''):'');
  $('archive-search').value=archiveQuery;Object.keys(archiveCriteria).forEach(k=>$('archive-'+k).value=archiveCriteria[k]);renderArchiveCards()};
/* Party sizes come from the recorded script ranges, not a fixed 2–12 list. */
(function(){const vis=Object.values(SCN).filter(c=>!c.hidden);const lo=Math.min(...vis.map(c=>c.min)),hi=Math.max(...vis.map(c=>c.max));
  $('archive-players').innerHTML='<option value="">Mọi số lượng</option>'+Array.from({length:hi-lo+1},(_,i)=>`<option value="${lo+i}">${lo+i} người</option>`).join('')})();

/* ---------- Script detail: sticky booking action on phones ---------- */
const detailBar=document.createElement('div');detailBar.className='detail-cta-bar';detailBar.innerHTML='<span id="dcb-text"></span><button class="case-primary" onclick="startBooking()">Đặt lịch chơi</button>';document.body.append(detailBar);

/* ---------- Mobile navigation: four destinations plus "Thêm" ---------- */
const NAV_MAIN=['home','list','booking','lookup'],NAV_MORE=['news','gms','about','faq'];
const navMore=document.createElement('div');navMore.id='subnav-more';navMore.hidden=true;$('subnav').after(navMore);
function toggleNavMore(force){const open=force!==undefined?force:navMore.hidden;navMore.hidden=!open;const b=$('subnav').querySelector('.more');if(b)b.setAttribute('aria-expanded',String(open))}
document.addEventListener('click',e=>{if(!e.target.closest('#subnav .more,#subnav-more'))toggleNavMore(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!navMore.hidden){toggleNavMore(false);$('subnav').querySelector('.more')?.focus()}});
const goBeforeFlow=go;
go=function(v){goBeforeFlow(v);document.body.dataset.view=v;document.body.dataset.side=S.side;toggleNavMore(false);
  if(S.side==='cust'){const cur=k=>k===v||(v==='detail'&&k==='list')||(v==='book'&&k==='booking')||(v==='post'&&k==='news');
    const inMore=NAV_MORE.find(cur);
    $('subnav').innerHTML=NAV_MAIN.map(k=>`<button aria-current="${cur(k)}" onclick="go('${k}')">${LBL[k]}</button>`).join('')+`<button class="more" aria-current="${!!inMore}" aria-expanded="false" aria-controls="subnav-more" onclick="toggleNavMore()">${inMore?LBL[inMore]:'Thêm'}<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>`;
    navMore.innerHTML=NAV_MORE.map(k=>`<button aria-current="${cur(k)}" onclick="go('${k}')">${LBL[k]}</button>`).join('')}
  if(v==='book')syncBookBack()};

/* ---------- Staff availability: day D locks at 23:59 on D−1 ---------- */
const AV_TODAY='2026-10-17';
const AV_PER=['Sáng','Chiều','Tối'],AV_PER_FULL=['Sáng 9h đến 12h','Chiều 12h đến 18h','Tối 18h đến 24h'];
const AV_DOW=['CN','T2','T3','T4','T5','T6','T7'];
const avDate=k=>new Date(k+'T00:00:00');
const avKey=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const avAdd=(k,n)=>{const d=avDate(k);d.setDate(d.getDate()+n);return avKey(d)};
/* The demo calendar treats 17/10 as Thứ 6 (see DAYS), one weekday behind the real 2026 calendar. */
const avLabel=k=>{const d=avDate(k);return `${AV_DOW[(d.getDay()+6)%7]} ${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}`};
const lcFirst=t=>t.charAt(0).toLowerCase()+t.slice(1);
const avLocked=k=>k<=AV_TODAY;
const avDeadline=k=>k===avAdd(AV_TODAY,1)?'Khoá lúc 23:59 hôm nay':`Khoá lúc 23:59 ${avLabel(avAdd(k,-1))}`;
const AV_RANGE=Array.from({length:10},(_,i)=>avAdd(AV_TODAY,i));
const AV_WEEKS=[{l:'Tuần này',start:'2026-10-13'},{l:'Tuần sau',start:'2026-10-20'}];
/* Illustrative registrations for the demo team. */
const AVAIL={};
(function(){const people=STAFF_LIST.map(s=>s.name);const seed=[[0,1,1],[0,1,1],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1]];
  people.forEach((p,pi)=>{AVAIL[p]={};for(let i=-4;i<10;i++){const k=avAdd(AV_TODAY,i),r=seed[(i+4+pi*3)%seed.length];AVAIL[p][k]=r.map((v,j)=>(pi+j+i)%5===0?0:v)}})})();
const AV_CUSTOM=[{who:'Huy',date:'2026-10-26',from:'17:00',to:'23:30',note:''}];
/* Week mode opens on the week that still has days to fill. */
let avDay=avAdd(AV_TODAY,1),avWeek=1,avErr='';

function avCell(p,k){return (AVAIL[p]&&AVAIL[p][k])||[0,0,0]}
function avToggle(k,i,on){if(avLocked(k))return;const cur=avCell(ME,k).slice();cur[i]=on?1:0;AVAIL[ME][k]=cur}
function avLockNote(k){return `<p class="av-lock" role="note"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="1.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>Lịch rảnh ${avLabel(k)} đã khoá lúc 23:59 ${avLabel(avAdd(k,-1))}. Cần đổi gấp, nhắn admin.</p>`}

renderAvail=function(){const m=S.avMode||'day';document.querySelectorAll('#avail-mode .ubtn').forEach((b,i)=>b.classList.toggle('primary',['day','week','custom'][i]===m));const box=$('avail-body');
  const rule=`<p class="av-rule">Lịch rảnh của một ngày khoá lúc 23:59 ngày hôm trước. Sau mốc đó chỉ admin sửa được.</p>`;
  if(m==='day'){const v=avCell(ME,avDay),lk=avLocked(avDay);
    box.innerHTML=rule+`<div class="av-days" role="group" aria-label="Chọn ngày">${AV_RANGE.map(k=>`<button type="button" class="ubtn ${k===avDay?'primary':''}" aria-pressed="${k===avDay}" onclick="avDay='${k}';renderAvail()">${k===AV_TODAY?'Hôm nay · ':''}${avLabel(k)}${avLocked(k)?' · đã khoá':''}</button>`).join('')}</div>
    ${lk?avLockNote(avDay):`<p class="av-deadline">${avDeadline(avDay)}</p>`}
    <div class="row">${AV_PER_FULL.map((l,i)=>`<label class="row av-check ${lk?'is-locked':''}"><input type="checkbox" ${v[i]?'checked':''} ${lk?'disabled':''} onchange="avToggle('${avDay}',${i},this.checked)"><span>${l}</span></label>`).join('')}</div>
    <div class="row" style="justify-content:flex-end;margin-top:14px"><button class="ubtn primary" ${lk?'disabled':''} onclick="toast('Đã lưu lịch rảnh ${avLabel(avDay)}');renderAvailOverview()">Lưu</button></div>`}
  else if(m==='week'){const wk=AV_WEEKS[avWeek],days=Array.from({length:7},(_,i)=>avAdd(wk.start,i)),next=days.find(k=>!avLocked(k));
    box.innerHTML=rule+`<div class="av-days" role="group" aria-label="Chọn tuần">${AV_WEEKS.map((w,i)=>`<button type="button" class="ubtn ${i===avWeek?'primary':''}" aria-pressed="${i===avWeek}" onclick="avWeek=${i};renderAvail()">${w.l} · ${avLabel(w.start).slice(3)} đến ${avLabel(avAdd(w.start,6)).slice(3)}</button>`).join('')}</div>
    <div class="tbl"><table class="av-week"><thead><tr><th></th>${days.map(k=>`<th class="${avLocked(k)?'locked':''}">${avLabel(k)}${avLocked(k)?'<small>đã khoá</small>':''}</th>`).join('')}</tr></thead><tbody>${AV_PER.map((r,i)=>`<tr><td>${r}</td>${days.map(k=>`<td class="${avLocked(k)?'locked':''}"><input type="checkbox" ${avCell(ME,k)[i]?'checked':''} ${avLocked(k)?'disabled':''} aria-label="${r} ${avLabel(k)}${avLocked(k)?', đã khoá':''}" onchange="avToggle('${k}',${i},this.checked)"></td>`).join('')}</tr>`).join('')}</tbody></table></div>
    <p class="av-deadline">${days.some(avLocked)?'Cột xám đã khoá. ':''}${next?avLabel(next)+': '+lcFirst(avDeadline(next))+'.':''}</p>
    <div class="row" style="justify-content:flex-end;margin-top:14px"><button class="ubtn primary" ${days.every(avLocked)?'disabled':''} onclick="toast('Đã lưu lịch rảnh ${wk.l.toLowerCase()}');renderAvailOverview()">Lưu</button></div>`}
  else{const minK=avAdd(AV_TODAY,1);
    box.innerHTML=rule+`<div class="row"><div class="ufield"><label for="av-date">Ngày</label><div class="in ${avErr?'err':''}"><input type="date" id="av-date" value="2026-10-25" min="${minK}" aria-invalid="${!!avErr}" aria-describedby="av-err"></div></div><div class="ufield"><label for="av-from">Từ</label><div class="in"><input type="time" id="av-from" value="17:00"></div></div><div class="ufield"><label for="av-to">Đến</label><div class="in"><input type="time" id="av-to" value="23:30"></div></div></div>
    <p class="av-err" id="av-err" ${avErr?'':'hidden'}>${avErr}</p>
    <div class="ufield" style="margin-top:12px"><label for="av-note">Ghi chú</label><div class="in"><input id="av-note" placeholder="Chỉ nhận kịch bản dưới 4 tiếng"></div></div><div class="row" style="justify-content:flex-end;margin-top:14px"><button class="ubtn primary" onclick="avAddCustom()">Thêm</button></div>
    ${AV_CUSTOM.filter(c=>c.who===ME).map(c=>`<div class="noteitem" style="margin-top:14px"><small>Đã đăng ký</small>${avLabel(c.date)} · ${c.from} đến ${c.to}${c.note?' · '+escapeText(c.note):''} · <span style="color:#8C92A0">${avLocked(c.date)?'đã khoá':lcFirst(avDeadline(c.date))}</span></div>`).join('')}`}
  renderAvailOverview()};
function avAddCustom(){const k=$('av-date').value,from=$('av-from').value,to=$('av-to').value;
  if(!k){avErr='Chọn ngày bạn rảnh.'}else if(avLocked(k)){avErr=`Lịch rảnh ${avLabel(k)} đã khoá lúc 23:59 ${avLabel(avAdd(k,-1))}. Chọn từ ${avLabel(avAdd(AV_TODAY,1))} trở đi, hoặc nhắn admin.`}else if(!from||!to||to<=from){avErr='Giờ kết thúc phải sau giờ bắt đầu.'}else avErr='';
  if(avErr){renderAvail();$('av-date').focus();return}
  AV_CUSTOM.push({who:ME,date:k,from,to,note:$('av-note').value.trim()});toast('Đã thêm khoảng rảnh '+avLabel(k));renderAvail()}

/* ---------- Team overview: staff read it; admin also edits any day and assigns game masters ---------- */
let avOverviewPer=-1;
const perOfTime=t=>{const h=+t.split(':')[0];return h<12?0:h<18?1:2};
/* Shifts are labelled "T6 24/10 19:00" in the demo calendar. */
const shiftsOn=k=>S.shifts.map((s,i)=>({s,i})).filter(x=>x.s.t.startsWith(avLabel(k)));
function renderAvailOverview(){document.querySelectorAll('.av-overview').forEach(el=>{
  const admin=S.side==='admin';
  const people=STAFF_LIST.map(s=>({n:s.name,r:s.role}));const pers=avOverviewPer<0?[0,1,2]:[avOverviewPer];
  const cell=(p,k)=>{const v=avCell(p.n,k),said=AV_PER.map((l,i)=>`${l} ${v[i]?'rảnh':'không'}`).join(', '),asg=shiftsOn(k).filter(x=>x.s.gm===p.n);
    const marks=`<span class="av-marks" aria-hidden="true">${pers.map(i=>`<span class="${v[i]?'on':''}">${v[i]?AV_PER[i][0]:'–'}</span>`).join('')}</span>${asg.length?`<span class="av-asg" aria-hidden="true">${asg.length} ca</span>`:''}<span class="sr">${p.n}, ${avLabel(k)}: ${said}${asg.length?`, đã gán ${asg.length} ca`:''}</span>`;
    return `<td class="${avLocked(k)?'locked':''}">${admin?`<button type="button" class="av-cellbtn" data-cell="${p.n}|${k}" onclick="avOpenCell('${p.n}','${k}')">${marks}</button>`:marks}</td>`};
  el.innerHTML=`<div class="hd"><div><h2>Lịch rảnh của cả đội</h2><div class="d">${avLabel(AV_RANGE[0])} đến ${avLabel(AV_RANGE[AV_RANGE.length-1])} · cột xám đã khoá với nhân viên${admin?'. Bấm một ô để sửa lịch rảnh hoặc gán ca.':', chỉ admin sửa.'}</div></div><div class="row" role="group" aria-label="Lọc buổi"><button class="ubtn ${avOverviewPer<0?'primary':''}" aria-pressed="${avOverviewPer<0}" onclick="avOverviewPer=-1;renderAvailOverview()">Cả ngày</button>${AV_PER.map((l,i)=>`<button class="ubtn ${avOverviewPer===i?'primary':''}" aria-pressed="${avOverviewPer===i}" onclick="avOverviewPer=${i};renderAvailOverview()">${l}</button>`).join('')}</div></div>
  <div class="bd"><p class="av-legend">S Sáng · C Chiều · T Tối; ô có chữ là rảnh, gạch ngang là không. Hàng cuối đếm người dẫn rảnh theo buổi (S1 C2 T3); đỏ là có buổi không ai rảnh.</p><div class="tbl"><table class="av-team"><thead><tr><th scope="col">Nhân sự</th>${AV_RANGE.map(k=>`<th scope="col" class="${avLocked(k)?'locked':''}">${k===AV_TODAY?'Hôm nay<br>':''}${avLabel(k)}${avLocked(k)?'<small>đã khoá</small>':''}</th>`).join('')}</tr></thead>
  <tbody>${people.map(p=>`<tr><th scope="row">${p.n}<small>${p.r}</small></th>${AV_RANGE.map(k=>cell(p,k)).join('')}</tr>`).join('')}</tbody>
  <tfoot><tr><th scope="row">Người dẫn rảnh</th>${AV_RANGE.map(k=>{const gm=pers.map(i=>people.filter(p=>p.r==='Người dẫn'&&avCell(p.n,k)[i]).length);const min=Math.min(...gm);return `<td class="${avLocked(k)?'locked':''}"><span class="pill ${min===0?'bad':min===1?'warn':'ok'}" title="${pers.map((i,j)=>AV_PER[i]+': '+gm[j]).join(', ')}">${pers.map((i,j)=>AV_PER[i][0]+gm[j]).join(' ')}</span></td>`}).join('')}</tr></tfoot></table></div>
  </div>`})}

/* A day's work: approved/suggested shifts (S.shifts) plus customer slots on the booking calendar (S.slots). */
function dayWork(k){const lbl=avLabel(k);
  const sh=S.shifts.map((s,i)=>({ref:'sh:'+i,t:s.t.split(' ')[2],name:s.sc,room:'Phòng '+s.room,n:s.n+' khách',gm:s.gm,ok:s.ok})).filter((x,i)=>S.shifts[i].t.startsWith(lbl));
  const sl=S.slots.filter(s=>s.day===lbl&&!s.ended&&people(s)>0).map(s=>({ref:'sl:'+s.id,t:s.t,name:sc(s).name,room:s.room,n:`${people(s)}/${s.cap} khách`,gm:s.gm,ok:!!s.pub}));
  return [...sh,...sl].sort((a,b)=>a.t.localeCompare(b.t))}
function avOpenCell(name,k){const v=avCell(name,k).slice(),isGm=STAFF_LIST.find(s=>s.name===name)?.role==='Người dẫn',list=dayWork(k);
  modal(`${name} · ${avLabel(k)}`,`${avLocked(k)?`<p class="av-lock" role="note">Ngày này đã khoá với nhân viên. Admin vẫn sửa được; ${name} sẽ nhận tin báo thay đổi.</p>`:''}
    <fieldset class="av-fs"><legend>Lịch rảnh</legend><div class="row">${AV_PER_FULL.map((l,i)=>`<label class="row av-check"><input type="checkbox" class="av-m" data-i="${i}" ${v[i]?'checked':''}><span>${l}</span></label>`).join('')}</div></fieldset>
    ${isGm?`<fieldset class="av-fs"><legend>Khung giờ trong ngày</legend>${list.length?list.map(x=>{const free=v[perOfTime(x.t)],mine=x.gm===name,swap=x.gm&&!mine;
      return `<div class="av-shift"><div><b>${x.t} · ${escapeText(x.name)}</b><small>${x.room} · ${x.n} · người dẫn: ${x.gm||'chưa có'}${x.ok?' · đã chốt':' · chưa chốt'}${free?'':` · ${name} chưa rảnh buổi ${AV_PER[perOfTime(x.t)].toLowerCase()}`}</small></div>${mine?'<span class="pill ok">Đang dẫn</span>':`<button class="ubtn ${free&&!swap?'primary':''}" onclick="avAssign('${x.ref}','${name}')">${swap?`Thay ${x.gm} bằng ${name}`:free?'Gán '+name:'Gán dù chưa rảnh'}</button>`}</div>`}).join(''):'<p class="av-deadline">Chưa có ca hay nhóm khách nào trong ngày này.</p>'}</fieldset>`:''}`,
    `<button class="ubtn" onclick="closeModal()">Huỷ</button><button class="ubtn primary" onclick="avSaveCell('${name}','${k}')">Lưu lịch rảnh</button>`)}
function avSaveCell(name,k){AVAIL[name][k]=[...document.querySelectorAll('#modal .av-m')].map(x=>x.checked?1:0);closeModal();toast(`Đã sửa lịch rảnh ${name} ${avLabel(k)}${avLocked(k)?' (ngày đã khoá)':''}`);render()}
function avAssign(ref,name){const [kind,id]=ref.split(':');let label,was;
  if(kind==='sh'){const s=S.shifts[+id];was=s.gm;s.gm=name;s.ok=true;label=`${s.t} · ${s.sc}`}
  else{const s=S.slots.find(x=>x.id===id);was=s.gm;s.gm=name;label=`${s.day} ${s.t} · ${sc(s).name}`}
  closeModal();toast(was&&was!==name?`Đã thay ${was} bằng ${name} ở ${label}`:`Đã gán ${name} vào ${label}`);render()}

const avPanel=()=>{const s=document.createElement('section');s.className='panel av-overview';s.style.marginTop='14px';return s};
$('v-avail').append(avPanel());
$('v-shifts').append(avPanel());
const renderShiftsBeforeFlow=renderShifts;
renderShifts=function(){renderShiftsBeforeFlow();renderAvailOverview()};

const renderBeforeFlow=render;
render=function(animate){renderBeforeFlow(animate);document.body.dataset.side=S.side;
  if(S.side==='cust'){markToday();if(S.view==='detail'){const c=SCN[S.scenario];$('dcb-text').innerHTML=`<b>${escapeText(c.name)}</b>${pplTxt(c)} · từ ${vnd(c.priceDay)}/người`}if(S.view==='book')syncBookBack()}};


/* =================== Third pass (2026-10-18) =================== */

/* ---------- Forming groups: only ones this party fits, on the chosen date, straight to contact ---------- */
renderGather=function(){document.querySelectorAll('.gather-list').forEach(el=>{const scope=el.dataset.scope;const inBooking=!!el.closest('#v-booking');
  const g=S.slots.filter(s=>s.mode==='join'&&!isCa(s)&&!slotPast(s)&&people(s)>0&&remaining(s)>=S.n&&(!inBooking||!bookingDayPicked||s.day===S.day)&&(scope!=='scenario'||s.sc===S.scenario));
  const compact=el.dataset.compact;
  el.innerHTML=g.slice(0,compact?3:9).map(s=>{const name=sc(s).name,when=`${s.day===TODAY_DAY?'Hôm nay':s.day.slice(0,2)} ${s.t}`;return `<div class="gather" style="${compact?'padding:8px 0':''}"><div><b style="font-size:${compact?'14px':'15px'}">${name}</b><small>${when} · đang gom ${people(s)}/${sc(s).min} · còn ${remaining(s)} chỗ</small></div><button class="btn quiet gather-join" aria-label="Vào nhóm ${escapeText(name)}, ${when}" onclick="S.mode='join';S.modeManual=true;holdFromList('${s.sc}','${s.id}')">Vào nhóm</button></div>`}).join('')
    ||`<p class="dim" style="padding:6px 0">Chưa có nhóm nào còn đủ ${S.n} chỗ${inBooking&&bookingDayPicked?' '+(S.day===TODAY_DAY?'hôm nay':S.day):''}.</p>`});
  const h=document.querySelector('.book-gather-mobile h3');if(h)h.textContent=`Nhóm đang gom${bookingDayPicked?' '+(S.day===TODAY_DAY?'hôm nay':S.day):''}, đủ chỗ cho ${S.n} người`};

/* ---------- Routes: every view and script has its own link; Back works; the city is remembered ---------- */
const ROUTE={home:'',list:'kham-pha',booking:'dat-lich',news:'tin-tuc',about:'ve-chung-toi',gms:'nguoi-dan',faq:'hoi-dap',lookup:'tra-cuu',policy:'coc-va-huy',chat:'nhom-chat'};
const ROUTE_BACK=Object.fromEntries(Object.entries(ROUTE).map(([k,v])=>[v,k]));
let routing=false,lastPost=null;
function routeOf(v){if(S.side!=='cust')return `#/${S.side==='admin'?'admin':'nhan-vien'}/${v}`;
  if(v==='detail')return `#/kich-ban/${S.scenario}`;if(v==='book')return `#/dat-lich/${S.scenario}`;if(v==='post'&&lastPost)return `#/tin-tuc/${lastPost}`;
  return ROUTE[v]!==undefined?`#/${ROUTE[v]}`:null}
function applyRoute(){const parts=location.hash.replace(/^#\/?/,'').split('/').filter(Boolean);routing=true;
  try{if(parts[0]==='admin'||parts[0]==='nhan-vien'){setSide(parts[0]==='admin'?'admin':'staff');go(parts[1]||(parts[0]==='admin'?'today':'myshifts'))}
    else{if(S.side!=='cust')setSide('cust');
      if(parts[0]==='kich-ban'&&SCN[parts[1]])openDetail(parts[1]);
      else if(parts[0]==='dat-lich'&&SCN[parts[1]])startBooking(parts[1]);
      else if(parts[0]==='tin-tuc'&&parts[1]&&NEWS.some(n=>n.id===parts[1]))openPost(parts[1]);
      else go(ROUTE_BACK[parts[0]||'']||'home')}}
  finally{routing=false}}
window.addEventListener('popstate',applyRoute);
const openPostBeforeRoute=openPost;openPost=function(id){lastPost=id;openPostBeforeRoute(id)};
const selectCityBeforeMemory=selectCity;
selectCity=function(key){selectCityBeforeMemory(key);try{localStorage.setItem('kbs-city',key)}catch(e){}};
const goBeforeRoute=go;
go=function(v){goBeforeRoute(v);if(routing)return;const h=routeOf(v);if(h!==null&&location.hash!==h&&!(h==='#/'&&!location.hash))history.pushState(null,'',h)};

/* ---------- Booking form from a script: where → when → who, then times ---------- */
(function(){const st1=$('st1'),loc=st1.querySelector('.book-location-fields'),filt=st1.querySelector('.filt'),days=filt.querySelector('.chips.days').parentElement;
  const line=document.createElement('div');line.className='book-loc-line';line.innerHTML='<span id="book-loc-text"></span><button type="button" class="btn quiet" aria-expanded="false" aria-controls="book-loc-fields" onclick="toggleBookingPlaceFields(this)">Đổi</button>';
  loc.id='book-loc-fields';loc.hidden=true;st1.insertBefore(line,loc);
  days.classList.add('book-days');filt.before(days);filt.classList.remove('filt3');filt.classList.add('book-who')})();
function syncBookLoc(){const t=$('book-loc-text');if(!t)return;mountBookingPlaceFields();t.innerHTML=venueSummaryHtml(currentLocation())}

/* ---------- Home: what is still open, priced per slot ---------- */
function renderHomeOpen(){const box=$('home-open');if(!box)return;const loc=currentLocation();
  const list=S.slots.filter(s=>!s.ended&&!isCa(s)&&!slotPast(s)&&!(s.mode==='full'&&people(s)>0)&&fit(s,S.n).ok).sort((a,b)=>DAYS.indexOf(a.day)-DAYS.indexOf(b.day)||a.t.localeCompare(b.t)).slice(0,6);
  $('home-open-note').textContent=`Cho nhóm ${S.n} người tại ${loc.name}. Chọn một giờ để giữ chỗ ngay.`;
  box.innerHTML=list.map(s=>{const c=sc(s),g=people(s),when=`${s.day===TODAY_DAY?'Hôm nay':s.day} · ${s.t}`;return `<button type="button" class="open-slot" onclick="holdFromList('${c.id}','${s.id}')" aria-label="${escapeText(c.name)}, ${when}, ${g?`đang gom ${g} trên ${c.min}`:'khung mới'}, ${vnd(priceAt(s))} mỗi người"><img src="${COVERS[c.id]}" alt="" width="64" height="80" loading="lazy"><span class="open-copy"><b>${escapeText(c.name)}</b><span class="open-when">${when}</span><span class="open-state ${g&&g<c.min?'near':''}">${g?`Đang gom ${g}/${c.min} · còn ${remaining(s)} chỗ`:'Khung mới · ghép lẻ hoặc cả nhóm'}</span></span><span class="open-price">${vnd(priceAt(s))}<small>/người</small></span></button>`}).join('')||'<p class="dim">Cuối tuần này đã kín. Xem lịch tuần sau ở trang Đặt lịch.</p>'}

/* ---------- Result: a hold waits for the venue to reach the guest ---------- */
const holdBeforeNote=hold;
hold=function(){holdBeforeNote();if($('st3').hidden)return;const{b}=myBk();if(!b)return;
  $('r-hold-note').innerHTML=`Quán sẽ gọi hoặc nhắn số <b>${escapeText(b.phone)}</b> trước giờ chơi. Nếu không liên hệ được, quán có thể huỷ chỗ để nhường cho nhóm khác.`};
const c1=AUTO.find(a=>a.k==='c1');if(c1)c1.t='Đang giữ chỗ {{code}}: {{scenario}} {{time}} tại {{location}}. Quán sẽ gọi số này trước giờ chơi. Giữ chỗ không mất phí.';
AUTO.splice(AUTO.findIndex(a=>a.k==='a3')+1,0,
  {g:'Admin',k:'a5',on:true,when:'T-12h, chỗ giữ chưa liên hệ được',ch:'Nhóm nội bộ',t:'Còn 12 giờ tới {{time}} {{scenario}}: {{k}} chỗ chưa liên hệ được ({{names}}). Liên hệ khách: {{link}}'},
  {g:'Admin',k:'a6',on:true,when:'T-2h, vẫn chưa liên hệ được',ch:'Nhóm nội bộ',t:'Còn 2 giờ tới {{time}} {{scenario}}: gọi {{name}} {{phone}}. Không liên hệ được thì huỷ chỗ để nhường nhóm khác: {{link}}'});

/* ---------- Admin queue: holds waiting for contact, with the T−12h / T−2h reminders ---------- */
const NOW_MIN=()=>{const [h,m]=S.clock.split(':').map(Number);return h*60+m};
function hoursUntil(s){const d=DAYS.indexOf(s.day)-DAYS.indexOf(TODAY_DAY);const [h,m]=s.t.split(':').map(Number);return (d*1440+h*60+m-NOW_MIN())/60}
let unconfirmedList=()=>S.slots.flatMap(s=>s.bks.filter(b=>b.status==='held'&&!b.channel&&!b.contacted).map(b=>({s,b}))).filter(x=>!slotPast(x.s)).sort((a,b)=>hoursUntil(a.s)-hoursUntil(b.s));
(function(){const q=$('v-queue').querySelector('.board');const p=document.createElement('section');p.className='panel';p.innerHTML='<div class="hd"><div><h2>Chỗ giữ chưa liên hệ được</h2><div class="d">Quán chưa liên hệ được khách. Nhắc admin lúc 12 giờ và 2 giờ trước giờ chơi; không liên hệ được thì admin huỷ.</div></div><span class="pill warn" id="cnt-unconf"></span></div><div id="unconf-list"></div>';q.prepend(p)})();
function renderUnconfirmed(){const list=unconfirmedList();$('cnt-unconf').textContent=list.length;
  $('unconf-list').innerHTML=list.map(({s,b})=>{const h=hoursUntil(s),stage=h<=2?['bad','Quá mốc 2 giờ: gọi khách ngay']:h<=12?['warn','Quá mốc 12 giờ: liên hệ khách']:['info',`Nhắc lúc ${Math.round(h-12)} giờ nữa`];
    return `<div class="bk" style="padding:12px 16px"><div class="who"><b>${b.name} · <a class="tel" href="tel:${b.phone}">${b.phone}</a></b><small>${b.id} · ${sc(s).name} · ${s.day} ${s.t} · ${escapeText(b.facilityName||locationForBooking(b).name)} · ${b.n} người · ${b.channel?'đã nhắn qua '+(b.channel==='zalo'?'Zalo':'Messenger'):'chưa nhắn quán'} · còn ${h<1?Math.max(0,Math.round(h*60))+' phút':Math.round(h)+' giờ'}</small><span class="pill ${stage[0]}" style="margin-top:6px">${stage[1]}</span></div><div class="row"><button class="ubtn" onclick="markContacted('${s.id}','${b.id}')">Đã liên hệ được</button><button class="ubtn danger" onclick="cancelUnreachable('${s.id}','${b.id}')">Huỷ · không liên hệ được</button></div></div>`}).join('')||'<p style="color:#8C92A0;padding:12px 16px">Mọi chỗ giữ đều đã xác nhận.</p>'}
function findBk(sid,bid){const s=S.slots.find(x=>x.id===sid);return{s,b:s.bks.find(x=>x.id===bid)}}
function markContacted(sid,bid){const{s,b}=findBk(sid,bid);b.contacted=true;S.feed.unshift({by:'Ngọc',at:tick(),txt:`Đã liên hệ ${b.id} ${b.name} · ${sc(s).name} ${s.day} ${s.t}.`});toast('Đã đánh dấu liên hệ được');render()}
function cancelUnreachable(sid,bid){const{s,b}=findBk(sid,bid);modal(`Huỷ ${b.id}?`,`<p style="color:#C9CDD6;font-size:13.5px">${b.name} (${b.phone}) chưa nhắn quán và không liên hệ được. Huỷ chỗ ${b.n} người ở ${sc(s).name} ${s.day} ${s.t} và mở lại cho nhóm khác.</p>`,`<button class="ubtn" onclick="closeModal()">Giữ lại</button><button class="ubtn danger" onclick="doCancelUnreachable('${sid}','${bid}')">Huỷ chỗ</button>`)}
function doCancelUnreachable(sid,bid){const{s,b}=findBk(sid,bid);b.status='cancelled';closeModal();S.feed.unshift({by:'Ngọc',at:tick(),txt:`Huỷ ${b.id} ${b.name}: không liên hệ được. Chỗ đã mở lại cho ${sc(s).name} ${s.day} ${s.t}.`});toast('Đã huỷ chỗ, chỗ đã mở lại');render()}

/* ---------- Small fixes: modal focus, help sheet Esc, star labels, duplicate CTA, repeated synopsis ---------- */
const modalBeforeFocus=modal;let modalReturn=null;
modal=function(t,b,f){modalReturn=document.activeElement;modalBeforeFocus(t,b,f);const first=$('modal').querySelector('[data-autofocus]')||$('modal').querySelector('#m-b input,#m-b select,#m-b button,#m-f button');first&&first.focus()};
const closeModalBeforeFocus=closeModal;
closeModal=function(){closeModalBeforeFocus();if(modalReturn&&document.contains(modalReturn))modalReturn.focus();modalReturn=null};
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;if($('modal').classList.contains('on')){closeModal();return}if(!$('support-sheet').hidden){toggleSupport();$('support').focus()}});
function labelStars(){document.querySelectorAll('.starsd').forEach(el=>{const n=(el.textContent.match(/★/g)||[]).length;if(n){el.setAttribute('role','img');el.setAttribute('aria-label',`${n} trên 5`)}})}
let ctaObserver=null;
function watchDetailCta(){const cta=document.querySelector('#v-detail .d-cta');if(!cta||!('IntersectionObserver' in window))return;ctaObserver?.disconnect();ctaObserver=new IntersectionObserver(([en])=>document.body.classList.toggle('detail-cta-visible',en.isIntersecting),{threshold:0});ctaObserver.observe(cta)}
watchDetailCta();

const renderBeforePass3=render;
render=function(animate){renderBeforePass3(animate);
  if(S.side==='cust'){if(S.view==='home')renderHomeOpen();if(S.view==='book')syncBookLoc();
    if(S.view==='detail'){const c=SCN[S.scenario];$('dcb-text').innerHTML=`<b>${escapeText(c.name)}</b>${pplTxt(c)} · ${Math.round(c.priceDay/1000)}k ngày · ${Math.round(c.priceNight/1000)}k tối`;
      const story=document.querySelector('#v-detail .detail-story');if(story)story.hidden=(c.desc||c.lede)===c.lede&&!c.desc}
    labelStars()}
  if(S.side==='admin')renderUnconfirmed()};

/* =================== Fourth pass (2026-10-18) =================== */

/* ---------- Holds count only after the guest messages the venue ---------- */
const holdBeforePending=hold;
hold=function(){holdBeforePending();if($('st3').hidden)return;const{s,b}=myBk();if(!b)return;
  b.status='pending';
  $('r-hold-note').innerHTML=`Chỗ chỉ được giữ khi bạn nhắn quán qua Messenger hoặc Zalo bên dưới, để không ai giữ chỗ ảo. Sau đó quán gọi số <b>${escapeText(b.phone)}</b> trước giờ chơi; nếu không liên hệ được, quán có thể huỷ chỗ.`;
  render()};
const openChatBeforePending=openChat;
openChat=function(ch){const{s,b}=myBk();
  if(b&&b.status==='pending'){if(slotPast(s)||remaining(s)<b.n){b.status='cancelled';toast('Chỗ này vừa có nhóm khác giữ trước. Chọn giờ khác nhé.');startBooking(s.sc);return}
    b.status='held';b.heldAt=S.clock;S.feed.unshift({by:'Bot',at:tick(),txt:`Khách nhắn quán, bắt đầu giữ chỗ: ${b.id} ${b.name} ${b.phone} · ${sc(s).name} ${s.day} ${s.t} · ${b.n} người.`});toast('Đã giữ chỗ. Quán sẽ gọi bạn trước giờ chơi.')}
  openChatBeforePending(ch)};
if(c1){c1.when='Khách nhắn quán lần đầu (chỗ bắt đầu được giữ)'}
unconfirmedList=()=>S.slots.flatMap(s=>s.bks.filter(b=>b.status==='held'&&!b.contacted).map(b=>({s,b}))).filter(x=>!slotPast(x.s)).sort((a,b)=>hoursUntil(a.s)-hoursUntil(b.s));

/* ---------- Same words for the same state ---------- */
const fitBeforeWords=fit;
fit=function(s,n){const f=fitBeforeWords(s,n);if(!f.txt)return f;
  return {...f,txt:f.txt.replace(/^Phù hợp · còn (\d+)$/,'Còn $1 chỗ').replace('Mở nhóm mới','Khung mới').replace('Phù hợp · nguyên team','Trống · cả phòng cho nhóm bạn')}};
document.querySelectorAll('.chips.modes').forEach(el=>{const p=document.createElement('p');p.className='mode-help';p.textContent='Ghép lẻ: chơi cùng khách khác cho đủ người. Nguyên team: cả phòng chỉ có nhóm bạn.';el.after(p)});

/* ---------- Weekdays and empty days: ask for a time instead of a dead end ---------- */
const isWeekday=d=>/^T[2-5] /.test(d);
function openToday(scid){return S.slots.some(s=>s.day===TODAY_DAY&&(!scid||s.sc===scid)&&!s.ended&&!isCa(s)&&fit(s,S.n).ok)}
function tuneDayChips(){document.querySelectorAll('.chips.days').forEach(box=>{const scid=box.dataset.for==='detail'?S.scenario:null;
  box.querySelectorAll('button').forEach(b=>{const m=(b.getAttribute('onclick')||'').match(/S\.day='([^']+)'/);if(!m)return;const d=m[1];
    if(b.disabled&&isWeekday(d)){b.disabled=false;b.removeAttribute('title');b.classList.add('weekday');b.innerHTML=`${d} <small>hẹn giờ</small>`}
    if(d===TODAY_DAY&&!openToday(scid)){b.classList.add('day-full');b.innerHTML=`Hôm nay · 17/10 <small>hết giờ</small>`}})})}
function requestForm(ctx){const scSel=ctx==='booking';const days=DAYS.filter(d=>!slotPast({day:d,t:'23:59'}));
  return `<form class="req-form" onsubmit="sendTimeRequest(event,'${ctx}')" novalidate><h3>Gửi giờ bạn muốn</h3><p class="dim">Quán gọi lại để chốt giờ và phòng. ${isWeekday(S.day)?'Thứ 2 đến thứ 5 không có khung cố định.':'Ngày này không còn khung giờ hợp với nhóm bạn.'}</p>
  <div class="req-grid">${scSel?`<label>Kịch bản<select name="sc">${Object.values(SCN).filter(c=>!c.hidden).map(c=>`<option value="${c.id}">${escapeText(c.name)}</option>`).join('')}</select></label>`:''}
  <label>Ngày<select name="day">${days.map(d=>`<option ${d===S.day?'selected':''}>${d}</option>`).join('')}</select></label>
  <label>Giờ bạn muốn<input name="want" placeholder="19:00 hoặc 20:00" autocomplete="off"></label>
  <label>Họ tên<input name="name" autocomplete="name"></label>
  <label>Số điện thoại<input name="phone" type="tel" inputmode="tel" autocomplete="tel"></label></div>
  <p class="error req-err" hidden></p><button class="case-primary" type="submit">Gửi yêu cầu cho ${S.n} người</button></form>`}
function sendTimeRequest(e,ctx){e.preventDefault();const f=e.target,v=k=>f.elements[k]?f.elements[k].value.trim():'';const phone=v('phone').replace(/\s/g,'');
  const err=!v('want')?'Nhập giờ bạn muốn, ví dụ 19:00.':!v('name')?'Nhập tên để quán gọi bạn.':!/^0\d{9}$/.test(phone)?'Nhập số điện thoại 10 số.':'';
  const box=f.querySelector('.req-err');if(err){box.textContent=err;box.hidden=false;f.querySelector(!v('want')?'[name=want]':!v('name')?'[name=name]':'[name=phone]').focus();return}
  const id='BK-0'+(++S.seq);S.reqs.unshift({id,name:v('name'),phone,sc:ctx==='booking'?v('sc'):S.scenario,want:`${v('day')} · ${v('want')}`,n:S.n,age:'vừa xong'});
  f.outerHTML=`<div class="req-done" role="status"><b>Đã gửi yêu cầu ${id}</b><p>Quán sẽ gọi <a class="tel" href="tel:${phone}">${phone}</a> để chốt giờ ${escapeText(v('day'))}, ${escapeText(v('want'))}. Chưa giữ chỗ cho tới khi quán xác nhận.</p></div>`}
function placeRequestForms(){
  if(S.view==='book'&&$('st1')&&!$('st1').hidden){let box=$('req-book');if(!box){box=document.createElement('div');box.id='req-book';$('lines').after(box)}
    const ok=S.slots.some(s=>s.sc===S.scenario&&s.day===S.day&&!s.ended&&!isCa(s)&&fit(s,S.n).ok);const want=isWeekday(S.day)||!ok;
    if(want&&box.dataset.for!==S.day+'|'+S.n){box.innerHTML=requestForm('book');box.dataset.for=S.day+'|'+S.n}else if(!want){box.innerHTML='';box.dataset.for=''}}
  if(S.view==='booking'&&bookingDayPicked){let box=$('req-booking');if(!box){box=document.createElement('div');box.id='req-booking';$('l-cards').after(box)}
    const any=Object.values(SCN).some(c=>!c.hidden&&matchSlots(c.id).some(s=>fit(s,S.n).ok));const want=isWeekday(S.day)||!any;
    if(want&&box.dataset.for!==S.day+'|'+S.n){box.innerHTML=requestForm('booking');box.dataset.for=S.day+'|'+S.n}else if(!want){box.innerHTML='';box.dataset.for=''}}}

/* ---------- Contact step: say what is being held ---------- */
(function(){const st2=$('st2');const p=document.createElement('div');p.className='bk-recap';p.id='bk-recap';st2.querySelector('.cluepath').after(p)})();
function renderRecap(){const s=S.slots.find(x=>x.id===S.slot);if(!s||!$('bk-recap'))return;const c=sc(s),loc=currentLocation();
  const addonNames=[['npc','NPC'],['costume','trang phục cổ trang']].filter(([k])=>S.addons?.[k]).map(([,v])=>v);$('bk-recap').innerHTML=`<div><b>${s.day===TODAY_DAY?'Hôm nay':s.day} · ${s.t}</b><span>${escapeText(c.name)} · ${S.n} người · ${S.mode==='team'?'nguyên team':'ghép lẻ'} · ${escapeText(loc.name)}${loc.address?' · '+escapeText(loc.address):''}</span>${addonNames.length?`<span>Yêu cầu thêm: ${addonNames.join(', ')} · cơ sở xác nhận phí</span>`:''}<span>Tổng ${vnd(S.n*priceAt(s))} · cọc ${vnd(DEP)}/người, chỉ khi nhóm đủ người</span></div><button type="button" class="btn quiet" onclick="goStep(1)">Đổi giờ</button>`}
const goStepBeforeRecap=goStep;
goStep=function(k,a,b){goStepBeforeRecap(k,a,b);if(k===2)renderRecap();syncBookBack()};
const syncBookBackBefore=syncBookBack;
syncBookBack=function(){syncBookBackBefore();const b=document.querySelector('#v-book .book-back button');if(b&&$('st3')&&!$('st3').hidden){b.textContent='← Về trang chủ';b.onclick=()=>go('home')}};

/* ---------- Admin: assignment conflicts ---------- */
const minOf=t=>{const [h,m]=t.split(':').map(Number);return h*60+m};
function conflictFor(list,x,name){return list.find(y=>y!==x&&y.gm===name&&Math.abs(minOf(y.t)-minOf(x.t))<240)}
avOpenCell=function(name,k){const v=avCell(name,k).slice(),isGm=STAFF_LIST.find(s=>s.name===name)?.role==='Người dẫn',list=dayWork(k);
  modal(`${name} · ${avLabel(k)}`,`${avLocked(k)?`<p class="av-lock" role="note">Ngày này đã khoá với nhân viên. Admin vẫn sửa được; ${name} sẽ nhận tin báo thay đổi.</p>`:''}
    <fieldset class="av-fs"><legend>Lịch rảnh</legend><div class="row">${AV_PER_FULL.map((l,i)=>`<label class="row av-check"><input type="checkbox" class="av-m" data-i="${i}" ${v[i]?'checked':''}><span>${l}</span></label>`).join('')}</div></fieldset>
    ${isGm?`<fieldset class="av-fs"><legend>Khung giờ trong ngày</legend>${list.length?list.map(x=>{const free=v[perOfTime(x.t)],mine=x.gm===name,swap=x.gm&&!mine,clash=!mine&&conflictFor(list,x,name);
      const why=[!free?`${name} chưa rảnh buổi ${AV_PER[perOfTime(x.t)].toLowerCase()}`:'',clash?`trùng ca ${clash.t} ${clash.name}`:''].filter(Boolean).join(' · ');
      const label=clash?'Gán dù trùng ca':swap?`Thay ${x.gm} bằng ${name}`:free?'Gán '+name:'Gán dù chưa rảnh';
      return `<div class="av-shift ${clash?'clash':''}"><div><b>${x.t} · ${escapeText(x.name)}</b><small>${x.room} · ${x.n} · người dẫn: ${x.gm||'chưa có'}${x.ok?' · đã chốt':' · chưa chốt'}</small>${why?`<small class="av-why">${why}</small>`:''}</div>${mine?'<span class="pill ok">Đang dẫn</span>':`<button class="ubtn ${free&&!swap&&!clash?'primary':''} ${clash?'danger':''}" ${clash?`data-confirm="Bấm lần nữa: ${name} sẽ dẫn 2 ca gần nhau"`:''} onclick="avAssignGuard(this,'${x.ref}','${name}')">${label}</button>`}</div>`}).join(''):'<p class="av-deadline">Chưa có ca hay nhóm khách nào trong ngày này.</p>'}</fieldset>`:''}`,
    `<button class="ubtn" onclick="closeModal()">Huỷ</button><button class="ubtn primary" onclick="avSaveCell('${name}','${k}')">Lưu lịch rảnh</button>`)};
function avAssignGuard(btn,ref,name){if(btn.dataset.confirm&&!btn.dataset.armed){btn.dataset.armed='1';btn.textContent=btn.dataset.confirm;return}avAssign(ref,name)}

/* ---------- Admin housekeeping ---------- */
(function(){const nav=$('adminnav'),q=nav.querySelector('[data-v="queue"]');nav.prepend(q)})();
function quietZeroBadges(){['cnt-nodep','cnt-unconf','cnt-req'].forEach(id=>{const el=$(id);if(el)el.classList.toggle('zero',el.textContent.trim()==='0')})}

/* Tapping the padding of a field box focuses its input. */
document.addEventListener('click',e=>{const box=e.target.closest('.f .in');if(box&&e.target===box){const i=box.querySelector('input,select,textarea');i&&i.focus()}});

const renderBeforePass4=render;
render=function(animate){renderBeforePass4(animate);
  if(S.side==='cust'){tuneDayChips();placeRequestForms();if(S.view==='book'&&$('st2')&&!$('st2').hidden)renderRecap()}
  if(S.side==='admin'){renderUnconfirmed();quietZeroBadges()}};

/* =================== Fifth pass (2026-10-19) =================== */

/* ---------- One step: the channel button sends the form and starts the hold ---------- */
function holdVia(ch){hold();if($('st3').hidden)return;openChat(ch)}

/* ---------- Booking from a script opens on the first day that still fits ---------- */
function firstOpenDay(scid){return DAYS.find(d=>!isWeekday(d)&&S.slots.some(s=>s.sc===scid&&s.day===d&&!s.ended&&!isCa(s)&&fit(s,S.n).ok))}
const startBookingBeforeDay=startBooking;
startBooking=function(id){startBookingBeforeDay(id);const scid=id||S.scenario;
  const fits=S.slots.some(s=>s.sc===scid&&s.day===S.day&&!s.ended&&!isCa(s)&&fit(s,S.n).ok);
  if(!fits){const d=firstOpenDay(scid);if(d&&d!==S.day){S.day=d;S.slot=null;render(true)}}};

/* ---------- The contact step has its own link, so reload and Back keep the chosen time ---------- */
const goStepBeforeRoute=goStep;
goStep=function(k,a,b){goStepBeforeRoute(k,a,b);if(routing||S.view!=='book')return;
  const h=k===2&&S.slot?`#/dat-lich/${S.scenario}/${S.slot}`:k===1?`#/dat-lich/${S.scenario}`:null;if(h&&location.hash!==h)history.pushState(null,'',h)};
function applyStepRoute(){const parts=location.hash.replace(/^#\/?/,'').split('/').filter(Boolean);
  if(parts[0]!=='dat-lich'||!parts[2])return;const sl=S.slots.find(x=>x.id===parts[2]&&x.sc===parts[1]);if(!sl||!fit(sl,S.n).ok)return;
  routing=true;try{holdFromList(parts[1],parts[2])}finally{routing=false}}
window.addEventListener('popstate',applyStepRoute);

/* ---------- Admin queue: holds exist only after a message; one clock for hours left ---------- */
S.slots.forEach(s=>s.bks.forEach(b=>{if(b.status==='held'&&!b.channel){b.channel='msgr';b.heldAt=b.heldAt||'09:15'}}));
renderUnconfirmed=function(){const list=unconfirmedList();$('cnt-unconf').textContent=list.length;
  $('unconf-list').innerHTML=list.map(({s,b})=>{const h=hoursUntil(s),left=h<1?Math.max(0,Math.round(h*60))+' phút':Math.round(h)+' giờ',stage=h<=2?['bad','Quá mốc 2 giờ: gọi khách ngay']:h<=12?['warn','Quá mốc 12 giờ: liên hệ khách']:['info',`Nhắc admin sau ${Math.round(h-12)} giờ nữa (mốc 12 giờ trước giờ chơi)`];
    return `<div class="bk" style="padding:12px 16px"><div class="who"><b>${b.name} · <a class="tel" href="tel:${b.phone}">${b.phone}</a></b><small>${b.id} · ${sc(s).name} · ${s.day} ${s.t} · ${escapeText(b.facilityName||locationForBooking(b).name)} · ${b.n} người · đã nhắn qua ${b.channel==='zalo'?'Zalo':'Messenger'}${b.heldAt?' lúc '+b.heldAt:''} · còn ${left} tới giờ chơi</small><span class="pill ${stage[0]}" style="margin-top:6px">${stage[1]}</span></div><div class="row"><button class="ubtn" onclick="markContacted('${s.id}','${b.id}')">Đã liên hệ được</button><button class="ubtn danger" onclick="cancelUnreachable('${s.id}','${b.id}')">Huỷ · không liên hệ được</button></div></div>`}).join('')||'<p style="color:#8C92A0;padding:12px 16px">Mọi chỗ giữ đều đã liên hệ được.</p>';
  document.querySelectorAll('.hrs-left').forEach(el=>{el.textContent=Math.round(hoursUntil({day:el.dataset.day,t:el.dataset.t}))})};

/* ---------- Time requests lead the screen, with field-level errors ---------- */
requestForm=function(ctx){const scSel=ctx==='booking';const days=DAYS.filter(d=>!slotPast({day:d,t:'23:59'}));
  const f=(name,label,input)=>`<label for="rq-${ctx}-${name}">${label} <b aria-hidden="true">*</b>${input}<span class="req-e" id="rq-${ctx}-${name}-e" hidden></span></label>`;
  return `<form class="req-form" onsubmit="sendTimeRequest(event,'${ctx}')" novalidate><h3>Gửi giờ bạn muốn</h3><p class="dim">${isWeekday(S.day)?'Thứ 2 đến thứ 5 không có khung cố định.':'Ngày này không còn khung giờ hợp với nhóm bạn.'} Quán gọi lại để chốt giờ và phòng.</p>
  <div class="req-grid">${scSel?f('sc','Kịch bản',`<select id="rq-${ctx}-sc" name="sc" required aria-describedby="rq-${ctx}-sc-e"><option value="">Chọn kịch bản</option>${Object.values(SCN).filter(c=>!c.hidden).map(c=>`<option value="${c.id}">${escapeText(c.name)}</option>`).join('')}</select>`):''}
  ${f('day','Ngày',`<select id="rq-${ctx}-day" name="day" aria-describedby="rq-${ctx}-day-e">${days.map(d=>`<option ${d===S.day?'selected':''}>${d}</option>`).join('')}</select>`)}
  ${f('want','Giờ bạn muốn',`<input id="rq-${ctx}-want" name="want" placeholder="19:00 hoặc 20:00" autocomplete="off" aria-describedby="rq-${ctx}-want-e">`)}
  ${f('name','Họ tên',`<input id="rq-${ctx}-name" name="name" autocomplete="name" aria-describedby="rq-${ctx}-name-e">`)}
  ${f('phone','Số điện thoại',`<input id="rq-${ctx}-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" aria-describedby="rq-${ctx}-phone-e">`)}</div>
  <button class="case-primary" type="submit">Gửi yêu cầu cho ${S.n} người</button></form>`};
sendTimeRequest=function(e,ctx){e.preventDefault();const f=e.target,v=k=>f.elements[k]?f.elements[k].value.trim():'';const phone=v('phone').replace(/\s/g,'');
  const errs={sc:ctx==='booking'&&!v('sc')?'Chọn kịch bản bạn muốn chơi.':'',want:!v('want')?'Nhập giờ bạn muốn, ví dụ 19:00.':'',name:!v('name')?'Nhập tên để quán gọi bạn.':'',phone:!/^0\d{9}$/.test(phone)?'Nhập số điện thoại 10 số.':''};
  let first=null;Object.entries(errs).forEach(([k,m])=>{const el=f.elements[k],box=$(`rq-${ctx}-${k}-e`);if(!el||!box)return;el.setAttribute('aria-invalid',String(!!m));box.textContent=m;box.hidden=!m;if(m&&!first)first=el});
  if(first){first.focus();return}
  const id='BK-0'+(++S.seq),scid=ctx==='booking'?v('sc'):S.scenario;S.reqs.unshift({id,name:v('name'),phone,sc:scid,want:`${v('day')} · ${v('want')}`,n:S.n,age:'vừa xong'});
  f.outerHTML=`<div class="req-done" role="status"><b>Đã gửi yêu cầu ${id} · ${escapeText(SCN[scid].name)}</b><p>Quán sẽ gọi <a class="tel" href="tel:${phone}">${phone}</a> để chốt giờ ${escapeText(v('day'))}, ${escapeText(v('want'))}. Chưa giữ chỗ cho tới khi quán xác nhận.</p></div>`};
const placeBeforeLead=placeRequestForms;
placeRequestForms=function(){placeBeforeLead();
  const rb=$('req-booking');if(rb&&S.view==='booking'){const on=!!rb.innerHTML.trim()&&isWeekday(S.day);$('bs2-body').classList.toggle('req-mode',on);if(on&&$('bs2-body').firstElementChild!==rb)$('bs2-body').prepend(rb);document.querySelector('#v-booking .book-gather-mobile')?.toggleAttribute('hidden',on)}
  const bk=$('req-book');if(bk&&S.view==='book'){$('st1').classList.toggle('req-mode',!!bk.innerHTML.trim())}};

/* ---------- Admin dialogs: a visible close, focus back on the cell after acting ---------- */
(function(){const box=$('modal').querySelector('.box');const x=document.createElement('button');x.type='button';x.className='modal-x';x.setAttribute('aria-label','Đóng');x.textContent='×';x.onclick=()=>closeModal();box.prepend(x)})();
let lastCell=null;
const avOpenCellBeforeFocus=avOpenCell;
avOpenCell=function(name,k){lastCell=`${name}|${k}`;avOpenCellBeforeFocus(name,k);const ft=$('m-f').querySelector('.ubtn:not(.primary)');if(ft)ft.textContent='Đóng'};
function refocusCell(){if(!lastCell)return;setTimeout(()=>{const b=[...document.querySelectorAll('.av-cellbtn')].find(x=>x.dataset.cell===lastCell&&x.offsetParent);b&&b.focus()},0)}
const avAssignBeforeFocus=avAssign;avAssign=function(r,n){avAssignBeforeFocus(r,n);refocusCell()};
const avSaveBeforeFocus=avSaveCell;avSaveCell=function(n,k){avSaveBeforeFocus(n,k);refocusCell()};

/* ---------- Home shows four stories so the grid never leaves an orphan ---------- */
renderSignatureHome=function(){const c=Object.values(SCN).filter(x=>!x.hidden);$('home-archive').innerHTML=c.slice(0,c.length>=4?4:2).map(archiveCard).join('');$('home-dispatch').innerHTML=NEWS.slice(0,3).map(dispatchCard).join('')};

/* ---------- Explore: genre and search first; duration, price and players behind one toggle ---------- */
(function(){const crit=document.querySelector('#v-list .archive-criteria');if(!crit)return;crit.id='archive-more';
  const b=document.createElement('button');b.type='button';b.className='archive-more-toggle';b.setAttribute('aria-controls','archive-more');b.setAttribute('aria-expanded','false');b.textContent='Lọc thêm: thời lượng, giá, số người';
  b.onclick=()=>{const open=crit.hidden;crit.hidden=!open;b.setAttribute('aria-expanded',String(open))};crit.hidden=true;crit.before(b)})();
const renderListBeforeMore=renderList;
renderList=function(){renderListBeforeMore();const any=Object.values(archiveCriteria).some(Boolean),crit=$('archive-more'),b=document.querySelector('.archive-more-toggle');if(any&&crit&&crit.hidden){crit.hidden=false;b&&b.setAttribute('aria-expanded','true')}};

/* =================== Sixth pass (2026-10-25) =================== */

/* ---------- After the hold: remember it, restate the rule, no transfer button before it is due ---------- */
const MY_KEY='kbs-my-booking';
function saveMine(){try{const{s,b}=myBk();if(b)localStorage.setItem(MY_KEY,JSON.stringify({slot:s.id,bk:b,chat:S.chat}))}catch(e){}}
(function restoreMine(){try{const m=JSON.parse(localStorage.getItem(MY_KEY)||'null');if(!m)return;const s=S.slots.find(x=>x.id===m.slot);if(!s)return;
  if(!s.bks.some(b=>b.id===m.bk.id))s.bks.push(m.bk);S.me={slot:s.id,bk:m.bk.id};S.chat=m.chat||[];const n=+m.bk.id.replace(/\D/g,'');if(n>S.seq)S.seq=n}catch(e){}})();
const openChatBeforeSave=openChat;openChat=function(ch){openChatBeforeSave(ch);saveMine()};
const sendProofBeforeSave=sendProof;sendProof=function(){sendProofBeforeSave();saveMine()};
const renderChatBeforeRule=renderChat;
renderChat=function(){const{s,b}=myBk();
  if(!s){$('chat-title').textContent='Chưa có chỗ nào';$('msgs').innerHTML='<div class="msg sys">Bạn chưa giữ chỗ trên máy này. Tra cứu bằng mã hoặc số điện thoại, hoặc chọn giờ chơi.</div>';$('my-status').innerHTML='<div><span>Tra cứu</span><b><a href="#/tra-cuu" onclick="go(\'lookup\');return false">Mở trang tra cứu</a></b></div>';$('my-stamp').innerHTML='';$('btn-proof').hidden=true;return}
  renderChatBeforeRule();const full=people(s)>=sc(s).min;
  $('btn-proof').hidden=!(full&&b.status==='held'&&!b.proof);
  let rule=$('my-rule');if(!rule){rule=document.createElement('p');rule.id='my-rule';rule.className='my-rule';$('my-status').after(rule)}
  rule.innerHTML=b.status==='held'?`Quán sẽ gọi <b>${escapeText(b.phone)}</b> trước giờ chơi. Không liên hệ được thì quán có thể huỷ chỗ. ${full?`Nhóm đã đủ người: cọc ${vnd(DEP)}/khách, quán xác nhận cọc thủ công khi nhận được.`:`Cọc ${vnd(DEP)}/khách chỉ khi nhóm đủ người; quán báo trong cuộc trò chuyện này.`}`:b.status==='deposited'?`Đã nhận cọc ${vnd(b.dep||0)}. Phần còn lại trả tại quán.`:''};

/* ---------- One order everywhere: place → date → group → script/time ---------- */
(function(){const art=document.querySelector('#v-booking article.sheet'),cityBox=$('booking-city'),filt=art.querySelector('.filt'),days=filt.querySelector('.chips.days').parentElement;
  const line=document.createElement('div');line.className='book-loc-line';line.innerHTML='<span id="booking-loc-text"></span><button type="button" class="btn quiet" aria-expanded="false" aria-controls="booking-place-fields" onclick="toggleBookingPlaceFields(this)">Đổi</button>';
  cityBox.before(line);mountBookingPlaceFields();$('booking-place-fields').hidden=true;document.querySelector('#booking-loc-text').innerHTML=venueSummaryHtml(currentLocation());days.classList.add('book-days');filt.before(days);filt.classList.remove('filt3');filt.classList.add('book-who')})();
/* Group and format collapse to one line once set; "Đổi" opens them. */
function groupLine(scope){const host=scope.querySelector('.book-who');if(!host)return;let line=scope.querySelector('.who-line');
  if(!line){line=document.createElement('div');line.className='who-line';host.before(line);host.hidden=true;host.dataset.collapsed='1'}
  line.innerHTML=`<span><b>${S.n} người · ${S.mode==='team'?'nguyên team':'ghép lẻ'}</b>${S.mode==='team'?'Cả phòng chỉ có nhóm bạn':'Chơi cùng khách khác cho đủ người'}</span><button type="button" class="btn quiet" aria-expanded="${!host.hidden}" onclick="const h=this.closest('.who-scope').querySelector('.book-who');h.hidden=!h.hidden;this.setAttribute('aria-expanded',String(!h.hidden));this.textContent=h.hidden?'Đổi':'Xong'">${host.hidden?'Đổi':'Xong'}</button>`}
document.querySelector('#v-booking .book-step').classList.add('who-scope');$('st1').classList.add('who-scope');

/* ---------- Assigning: block real overlaps, warn on tight turnarounds ---------- */
function spanOf(x){const scn=Object.values(SCN).find(c=>c.name===x.name);const dur=(scn?scn.durMax:4)*60;return [minOf(x.t),minOf(x.t)+dur]}
const avOpenCellBeforeBlock=avOpenCell;
avOpenCell=function(name,k){avOpenCellBeforeBlock(name,k);const list=dayWork(k);
  document.querySelectorAll('#modal .av-shift').forEach((row,i)=>{const x=list[i];if(!x||x.gm===name)return;const btn=row.querySelector('button');if(!btn)return;
    const [a1,a2]=spanOf(x);const hit=list.find(y=>y!==x&&y.gm===name&&(()=>{const [b1,b2]=spanOf(y);return a1<b2&&b1<a2})());
    if(hit){btn.disabled=true;btn.className='ubtn';btn.textContent=`Trùng giờ ${hit.t} ${hit.name}`;delete btn.dataset.confirm;row.classList.add('clash');const why=row.querySelector('.av-why');if(why)why.textContent=`${name} đang dẫn ${hit.name} ${hit.t}–${String(Math.floor(spanOf(hit)[1]/60)).padStart(2,'0')}:${String(spanOf(hit)[1]%60).padStart(2,'0')}, không thể dẫn cùng lúc`}
    else if(btn.dataset.confirm){btn.dataset.confirm=`Bấm lần nữa: ${name} dẫn 2 ca sát nhau`;if(x.gm)btn.textContent=`Thay ${x.gm} bằng ${name} (sát ca)`}})};

/* ---------- Deposits: 50.000đ per guest, confirmed by hand; /xn or /confirm in the internal group ---------- */
(function(){const feed=$('feed');const box=document.createElement('form');box.className='cmd';box.setAttribute('aria-label','Lệnh nhanh');
  box.innerHTML='<label for="cmd-in">Lệnh nhanh</label><div class="cmd-row"><input id="cmd-in" autocomplete="off" spellcheck="false" placeholder="/xn BK-0191"><button class="ubtn primary" type="submit">Gửi</button></div><p class="cmd-help"><code>/xn</code> hoặc <code>/confirm</code> + mã đặt chỗ (+ số tiền nếu khác). Mặc định ${vnd(DEP)} × số khách của chỗ đó.</p>';
  box.querySelector('.cmd-help').innerHTML=box.querySelector('.cmd-help').innerHTML.replace('${vnd(DEP)}',vnd(DEP));
  box.onsubmit=e=>{e.preventDefault();runCommand($('cmd-in').value);$('cmd-in').value='';$('cmd-in').focus()};feed.parentElement.append(box)})();
function runCommand(raw){const line=raw.trim();if(!line)return;const by=S.side==='admin'?'Ngọc (admin)':'Lan';S.feed.unshift({by,at:tick(),txt:line});
  const m=line.match(/^\/(xn|confirm)\s+(BK-?\s*\d+)(?:\s+([\d.,]+k?))?\s*$/i);
  const reply=t=>{S.feed.unshift({by:'Bot',at:tick(),txt:t});render()};
  if(!m)return reply('Không hiểu lệnh. Dùng: /xn BK-0191 hoặc /confirm BK-0191 150000.');
  const code='BK-'+m[2].replace(/\D/g,'').padStart(4,'0');let found=null;S.slots.forEach(s=>s.bks.forEach(b=>{if(b.id===code)found={s,b}}));
  if(!found)return reply(`Không tìm thấy ${code}.`);const{s,b}=found;
  if(b.status==='pending')return reply(`${code} chưa giữ chỗ: khách chưa nhắn quán.`);
  if(b.status==='cancelled')return reply(`${code} đã huỷ.`);
  if(b.status==='deposited')return reply(`${code} đã xác nhận cọc ${vnd(b.dep||0)} trước đó.`);
  let v=m[3]?m[3].toLowerCase():'';v=v?(v.endsWith('k')?parseFloat(v)*1000:parseInt(v.replace(/[.,]/g,''))):DEP*b.n;
  b.status='deposited';b.dep=v;
  if(S.me&&S.me.bk===b.id){S.chat.push({k:'them',t:`Đã nhận cọc ${vnd(v)} cho ${b.id}. Nhóm hiện ${people(s)}/${s.cap} người.`});saveMine()}
  afterChange(s);reply(`Đã xác nhận cọc ${vnd(v)} · ${b.id} ${b.name} · ${sc(s).name} ${s.day} ${s.t}${people(s)<sc(s).min?' · lưu ý: nhóm chưa đủ người':''}.`);toast(`Đã xác nhận cọc ${b.id}`)}

/* ---------- Home: party size can change right where the open slots are ---------- */
const renderHomeOpenBeforeN=renderHomeOpen;
renderHomeOpen=function(){renderHomeOpenBeforeN();const note=$('home-open-note');if(!note)return;const loc=currentLocation();
  note.innerHTML=`<span>Tại ${loc.name}. Chọn một giờ để giữ chỗ ngay.</span><span class="open-n" role="group" aria-label="Số người"><button type="button" class="btn quiet" onclick="setN(-1)" aria-label="Bớt một người" ${S.n<=1?'disabled':''}>−</button><b>${S.n} người</b><button type="button" class="btn quiet" onclick="setN(1)" aria-label="Thêm một người" ${S.n>=8?'disabled':''}>+</button></span>`};

/* ---------- Weekday request: the chosen day is not asked again ---------- */
const requestFormBeforeDay=requestForm;
requestForm=function(ctx){const html=requestFormBeforeDay(ctx);const day=S.day;
  return html.replace(/<label for="rq-[a-z]+-day">[\s\S]*?<\/label>/,`<p class="req-day">Ngày <b>${day}</b> · đổi ở bước chọn ngày<input type="hidden" name="day" value="${day}"></p>`).replace(/<p class="dim">Thứ 2 đến thứ 5 không có khung cố định\. /,'<p class="dim">')};

const renderBeforePass6=render;
render=function(animate){renderBeforePass6(animate);
  if(S.side==='cust'){if(S.view==='booking'){const l=currentLocation();$('booking-loc-text').innerHTML=venueSummaryHtml(l);mountBookingPlaceFields();groupLine(document.querySelector('#v-booking .who-scope'))}
    if(S.view==='book'&&!$('st1').hidden)groupLine($('st1'))}};

/* =================== Seventh pass (2026-10-25) =================== */

/* ---------- One clock: the demo "now" stays at the brief's time ---------- */
tick=function(){return S.clock};

/* ---------- Status words follow the glossary (spec 1.5) ---------- */
const stampBeforeWords=stampOf;
stampOf=function(s,b){if(b.status==='held'&&!b.proof&&!b.bypass&&people(s)<sc(s).min)return['red','Đang giữ chỗ'];return stampBeforeWords(s,b)};
(function(){const h=$('unconf-list').previousElementSibling.querySelector('h2');if(h)h.textContent='Chỗ giữ chưa liên hệ được'})();

/* ---------- Opening a time that no longer fits: say so, never crash ---------- */
const holdFromListBeforeGuard=holdFromList;
holdFromList=function(id,slotId){const sl=S.slots.find(x=>x.id===slotId);
  const mine=S.me&&S.me.slot===slotId&&myBk().b&&['held','deposited'].includes(myBk().b.status);
  if(mine){toast(`Bạn đã giữ chỗ khung này (${myBk().b.id}).`);go('chat');return}
  if(!sl||slotPast(sl)||!fit(sl,S.n).ok){toast(`Khung này vừa hết chỗ cho ${S.n} người. Chọn giờ khác nhé.`);startBooking(id);return}
  holdFromListBeforeGuard(id,slotId)};

/* ---------- The guest's own hold: status strip above the chat, and a way back from Home and the header ---------- */
function myHoldLine(){const{s,b}=myBk();if(!s||!b||!['held','deposited','pending'].includes(b.status))return null;const st=stampOf(s,b);return{s,b,st,when:`${s.day===TODAY_DAY?'Hôm nay':s.day} · ${s.t}`}}
function renderMyHold(){const m=myHoldLine();
  let pill=$('my-hold-pill');if(!pill){pill=document.createElement('a');pill.id='my-hold-pill';pill.href='#/nhom-chat';pill.onclick=e=>{e.preventDefault();go('chat')};$('city-switch').before(pill)}
  pill.hidden=!m||S.side!=='cust'||S.view==='chat';if(m){pill.innerHTML=`<span>Chỗ của bạn</span><b>${m.b.id}</b>`;pill.setAttribute('aria-label',`Chỗ của bạn, mã ${m.b.id}, ${m.st[1]}`)}
  let card=$('home-my-hold');if(!card){card=document.createElement('a');card.id='home-my-hold';card.href='#/nhom-chat';card.onclick=e=>{e.preventDefault();go('chat')};document.querySelector('#v-home .signature-home').prepend(card)}
  card.hidden=!m;if(m)card.innerHTML=`<span class="stamp ${m.st[0]}">${m.st[1]}</span><span><b>${escapeText(sc(m.s).name)} · ${m.when}</b>${m.b.id} · ${escapeText(m.b.facilityName||locationForBooking(m.b).name)} · ${m.b.n} người · quán sẽ gọi ${escapeText(m.b.phone)} trước giờ chơi</span><span class="go">Xem chỗ của bạn →</span>`;
  if(S.view==='chat'){let strip=$('my-hold-strip');const win=document.querySelector('.chatwin');if(!strip&&win){strip=document.createElement('div');strip.id='my-hold-strip';win.before(strip)}
    if(strip){strip.hidden=!m;if(m)strip.innerHTML=`<span class="stamp ${m.st[0]}">${m.st[1]}</span><div><b>${m.b.id} · ${escapeText(sc(m.s).name)} · ${m.when}</b><span>${escapeText(m.b.facilityName||locationForBooking(m.b).name)} · ${m.b.n} người · ${people(m.s)}/${sc(m.s).min} người tối thiểu. Quán sẽ gọi ${escapeText(m.b.phone)} trước giờ chơi; không liên hệ được thì có thể huỷ chỗ.</span></div>`}}}

/* ---------- /xn before the group is full needs the word "truoc" ---------- */
runCommand=function(raw){const line=raw.trim();if(!line)return;const by=S.side==='admin'?'Ngọc (admin)':'Lan (Trực page)';S.feed.unshift({by,at:tick(),txt:line});
  const m=line.match(/^\/(xn|confirm)\s+(BK-?\s*\d+)(?:\s+([\d.,]+k?))?(?:\s+(trước|truoc))?\s*$/i);
  const reply=t=>{S.feed.unshift({by:'Bot',at:tick(),txt:t});render()};
  if(!m)return reply('Không hiểu lệnh. Dùng: /xn BK-0191, /xn BK-0191 150k, hoặc thêm "truoc" nếu nhóm chưa đủ người.');
  const code='BK-'+m[2].replace(/\D/g,'').padStart(4,'0');let found=null;S.slots.forEach(s=>s.bks.forEach(b=>{if(b.id===code)found={s,b}}));
  if(!found)return reply(`Không tìm thấy ${code}.`);const{s,b}=found;
  if(b.status==='pending')return reply(`${code} chưa giữ chỗ: khách chưa nhắn quán.`);
  if(b.status==='cancelled')return reply(`${code} đã huỷ.`);
  if(b.status==='deposited')return reply(`${code} đã xác nhận cọc ${vnd(b.dep||0)} trước đó.`);
  const short=people(s)<sc(s).min;
  if(short&&!m[4])return reply(`${code}: nhóm mới ${people(s)}/${sc(s).min} người, chưa tới lúc cọc. Nếu khách đã chuyển trước, gõ /xn ${code}${m[3]?' '+m[3]:''} truoc.`);
  let v=m[3]?m[3].toLowerCase():'';v=v?(v.endsWith('k')?parseFloat(v)*1000:parseInt(v.replace(/[.,]/g,''))):DEP*b.n;
  b.status='deposited';b.dep=v;
  if(S.me&&S.me.bk===b.id){S.chat.push({k:'them',t:`Đã nhận cọc ${vnd(v)} cho ${b.id}. Nhóm hiện ${people(s)}/${s.cap} người.`});saveMine()}
  b.early=short;afterChange(s);reply(`Đã xác nhận cọc ${vnd(v)} · ${b.id} ${b.name} · ${sc(s).name} ${s.day} ${s.t}${short?' · ghi nhận chuyển trước khi đủ người':''}.`);toast(`Đã xác nhận cọc ${b.id}`)};
(function(){const h=document.querySelector('.cmd-help');if(h)h.innerHTML=`<code>/xn</code> hoặc <code>/confirm</code> + mã đặt chỗ (+ số tiền nếu khác). Mặc định ${vnd(DEP)} × số khách. Nhóm chưa đủ người: thêm <code>truoc</code>.`})();
const feedTime=t=>String(t||'').padStart(5,'0');

/* ---------- Forms: an error clears as soon as the field is fixed ---------- */
document.addEventListener('input',e=>{const el=e.target;if(el.getAttribute('aria-invalid')!=='true')return;
  const ok=el.type==='tel'||el.name==='phone'||el.id==='f-phone'?/^0\d{9}$/.test(el.value.replace(/\s/g,'')):!!el.value.trim();if(!ok)return;
  el.setAttribute('aria-invalid','false');const ids=(el.getAttribute('aria-describedby')||'').split(' ');ids.forEach(id=>{const m=id&&$(id);if(m&&(m.classList.contains('req-e')||m.classList.contains('error')))m.hidden=true});
  const box=el.closest('.in');if(box)box.classList.remove('err')});

/* ---------- Weekday request: label stays on one line; returning guests are pre-filled ---------- */
const requestFormBeforePrefill=requestForm;
requestForm=function(ctx){let html=requestFormBeforePrefill(ctx).replace(/(<label for="rq-[a-z]+-[a-z]+">)([^<]+) <b aria-hidden="true">\*<\/b>/g,'$1<span class="req-l">$2 <b aria-hidden="true">*</b></span>');
  const{b}=myBk();if(b){html=html.replace(/(name="name" autocomplete="name")/,`$1 value="${escapeText(b.name)}"`).replace(/(name="phone" type="tel")/,`$1 value="${escapeText(b.phone)}"`)}return html};
const sendTimeRequestBeforePlain=sendTimeRequest;
sendTimeRequest=function(e,ctx){sendTimeRequestBeforePlain(e,ctx);const done=document.querySelector(`#req-${ctx==='booking'?'booking':'book'} .req-done a.tel`);if(done)done.replaceWith(Object.assign(document.createElement('b'),{textContent:done.textContent}))};

/* ---------- Navigation items are links (open in a new tab, share), with a skip link ---------- */
function linkify(btn,k){const a=document.createElement('a');a.href=routeOf(k)||'#/';a.className=btn.className;a.dataset.v=btn.dataset.v||k;if(btn.getAttribute('aria-current'))a.setAttribute('aria-current',btn.getAttribute('aria-current'));a.innerHTML=btn.innerHTML;a.addEventListener('click',ev=>{if(ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.button===1)return;ev.preventDefault();go(k)});btn.replaceWith(a)}
document.querySelectorAll('#custnav button[data-v]').forEach(b=>{const k=b.dataset.v;const prev=S.side;S.side='cust';linkify(b,k);S.side=prev});
const goBeforeLinks=go;
go=function(v){goBeforeLinks(v);if(S.side==='cust'){document.querySelectorAll('#subnav button[onclick^="go("],#subnav-more button[onclick^="go("]').forEach(b=>{const k=(b.getAttribute('onclick').match(/go\('([a-z]+)'\)/)||[])[1];if(k)linkify(b,k)})}
  document.querySelectorAll('#custnav a[data-v]').forEach(a=>a.setAttribute('aria-current',String(a.dataset.v===v||(v==='detail'&&a.dataset.v==='list')||(v==='book'&&a.dataset.v==='booking')||(v==='post'&&a.dataset.v==='news'))))};
(function(){const skip=document.createElement('a');skip.className='skip-link';skip.href='#';skip.textContent='Bỏ qua tới nội dung';
  skip.onclick=e=>{e.preventDefault();const root=S.side==='cust'?$('side-cust'):$('side-staff');const view=root&&visibleView(root)||root;const h=view&&view.querySelector('h1,h2');const t=h||view;if(t){t.tabIndex=-1;t.focus()}};document.body.prepend(skip)})();

/* ---------- Help sheet: a scrim on phones, closes on tap outside ---------- */
const toggleSupportBeforeScrim=toggleSupport;
toggleSupport=function(){toggleSupportBeforeScrim();document.body.classList.toggle('support-open',!$('support-sheet').hidden)};
(function(){const sc=document.createElement('div');sc.className='support-scrim';sc.onclick=()=>{if(!$('support-sheet').hidden)toggleSupport()};document.body.append(sc)})();

/* ---------- Contact copy: the phone is for the call-back; notices go through the chat channel ---------- */
(function(){const h=document.querySelector('#f-phone-in')?.parentElement.querySelector('.help');if(h)h.textContent='Quán gọi số này để liên hệ trước giờ chơi.'})();

/* ---------- Overlap reason is announced with the disabled button ---------- */
const avOpenCellBeforeAria=avOpenCell;
avOpenCell=function(name,k){avOpenCellBeforeAria(name,k);document.querySelectorAll('#modal .av-shift').forEach((row,i)=>{const why=row.querySelector('.av-why'),btn=row.querySelector('button');if(why&&btn){why.id='av-why-'+i;btn.setAttribute('aria-describedby',why.id)}})};

const renderBeforePass7=render;
render=function(animate){S.feed.sort((a,b)=>feedTime(b.at).localeCompare(feedTime(a.at)));renderBeforePass7(animate);renderMyHold()};

/* =================== Eighth pass (2026-10-25) =================== */

/* An early transfer is not a confirmed deposit for a group that is not full yet. */
const stampBeforeEarly=stampOf;
stampOf=function(s,b){if(b.status==='deposited'&&b.early&&people(s)<sc(s).min)return['amber','Đã chuyển cọc trước'];return stampBeforeEarly(s,b)};

/* Script cards are links: open in a new tab, share, long-press on phones. */
archiveCard=function(c){const href=`#/kich-ban/${c.id}`,name=escapeText(c.name),go_=`openDetail('${c.id}');return false`;
  return `<article class="archive-card"><a class="archive-art" href="${href}" onclick="${go_}" aria-label="Khám phá kịch bản ${name}"><img src="${COVERS[c.id]}" alt="Bìa ${name}" loading="lazy" width="360" height="450"></a><div class="archive-copy"><div class="archive-tags">${c.tags.slice(0,2).map(escapeText).join(' · ')}</div><a class="archive-title" href="${href}" onclick="${go_}"><h2>${name}</h2></a><p>${escapeText(c.lede)}</p><div class="archive-facts"><span>${pplTxt(c)}</span><span>${compactDuration(c)}</span><span class="archive-price">Từ ${Math.round(c.priceDay/1000)}k</span></div><a class="archive-read" href="${href}" onclick="${go_}" aria-label="Đọc hồ sơ ${name}">Đọc hồ sơ <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg></a></div></article>`};

/* A link to a script that does not exist says so instead of silently showing Home. */
function checkScriptRoute(){const p=location.hash.replace(/^#\/?/,'').split('/');if((p[0]==='kich-ban'||p[0]==='dat-lich')&&p[1]&&!SCN[p[1]]){toast('Không tìm thấy kịch bản này. Xem các kịch bản đang có.');routing=true;try{go('list')}finally{routing=false}history.replaceState(null,'','#/kham-pha')}}
window.addEventListener('popstate',checkScriptRoute);

/* Weekday request: a real time picker instead of free text. */
const requestFormBeforeTime=requestForm;
requestForm=function(ctx){return requestFormBeforeTime(ctx).replace('name="want" placeholder="19:00 hoặc 20:00" autocomplete="off"','name="want" type="time" min="09:00" max="22:30" step="900" autocomplete="off"').replace('Giờ bạn muốn <b','Giờ muốn bắt đầu <b')};

try{const city=localStorage.getItem('kbs-city');if(city&&LOCATIONS[city]&&!S.city){routing=true;selectCityBeforeMemory(city);routing=false}}catch(e){routing=false}
document.body.dataset.view=S.view;
/* Staff and admin links open straight into the portal: the customer city chooser is not their concern. */
if(/^#\/(admin|nhan-vien)(\/|$)/.test(location.hash)&&!S.city){S.city='hcm';document.body.classList.remove('city-pick');$('city-gate').hidden=true;document.body.style.overflow=''}
if(location.hash&&location.hash!=='#/')applyRoute();else{routing=true;go(S.view);routing=false}

applyStepRoute();

checkScriptRoute();
