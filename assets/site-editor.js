/* Admin in-place editing of the customer site: hover any text or image on the real page, click to change it.
   Text edits are keyed by the original wording, so a change follows that wording wherever it renders.
   Image edits are keyed by the original source; script covers also update COVERS so every card follows.
   Price, players and duration open a small form for the script under the cursor; schedules stay in the admin views.
   Demo storage is this browser only. */

const EDIT_STORE='kbs-site-edits-v1';
const SITE_EDITS={text:{},img:{},cover:{},scn:{},pos:{},addScn:{},addNews:{},rmScn:{},rmNews:{},meta:{},alt:{}};
const EDIT_EXTRA=['addScn','addNews','rmScn','rmNews','meta','alt'];
const editHistory=[];
let siteEditing=false,editPreview=false;
const SCN_FIELDS=[['priceDay','Giá ban ngày (đ/người)'],['priceNight','Giá từ 20h (đ/người)'],['min','Số người tối thiểu'],['max','Số người tối đa'],['durMin','Thời lượng từ (giờ)'],['durMax','Thời lượng đến (giờ)']];
const COVERS_ORIG={...COVERS};
const SCN_META_KEYS=['diff','horror','age','badge','tags'];
const SCN_ORIG=Object.fromEntries(Object.entries(SCN).map(([k,c])=>[k,{...Object.fromEntries(SCN_FIELDS.map(([f])=>[f,c[f]])),diff:c.diff,horror:c.horror,age:c.age,badge:c.badge||'',tags:[...(c.tags||[])]}]));
try{const saved=JSON.parse(localStorage.getItem(EDIT_STORE)||'null');if(saved){Object.assign(SITE_EDITS.text,saved.text||{});Object.assign(SITE_EDITS.img,saved.img||{});Object.assign(SITE_EDITS.cover,saved.cover||{});Object.assign(SITE_EDITS.scn,saved.scn||{});Object.assign(SITE_EDITS.pos,saved.pos||{});EDIT_EXTRA.forEach(k=>Object.assign(SITE_EDITS[k],saved[k]||{}))}}catch(e){}
Object.entries(SITE_EDITS.cover).forEach(([k,v])=>{if(COVERS[k]!==undefined){SITE_EDITS.cover[k]={from:COVERS[k],to:v.to||v};COVERS[k]=SITE_EDITS.cover[k].to}});
Object.entries(SITE_EDITS.scn).forEach(([k,v])=>{if(SCN[k])Object.assign(SCN[k],v)});

const DRAFT_STORE='kbs-site-draft-v1';
const serialEdits=()=>JSON.stringify({...Object.fromEntries(EDIT_EXTRA.map(k=>[k,SITE_EDITS[k]])),text:SITE_EDITS.text,img:SITE_EDITS.img,scn:SITE_EDITS.scn,pos:SITE_EDITS.pos,cover:Object.fromEntries(Object.entries(SITE_EDITS.cover).map(([k,v])=>[k,{to:v.to}]))});
let PUBLISHED=null;
function saveEdits(){try{localStorage.setItem(siteEditing?DRAFT_STORE:EDIT_STORE,serialEdits());return true}
  catch(e){toast('Ảnh quá lớn để lưu trong bản demo. Thay đổi giữ đến khi tải lại trang.');return false}}
const editCount=()=>Object.keys(SITE_EDITS.text).length+Object.keys(SITE_EDITS.img).length+Object.keys(SITE_EDITS.cover).length+Object.keys(SITE_EDITS.scn).length;

/* ---------- Applying edits after every render ---------- */
const EDIT_ROOTS=()=>[$('side-cust'),$('city-gate')];
const bgUrl=el=>{const m=(el.style.backgroundImage||'').match(/^url\(["']?(.*?)["']?\)$/);return m?m[1]:null};
const normText=el=>el.textContent.replace(/\s+/g,' ').trim();
/* A block counts as rich text when every child is inline phrasing (a heading with <br> and <em>, a paragraph with <b>). */
const INLINE=new Set(['B','STRONG','EM','I','SMALL','BR','SPAN','A','MARK','U','S']);
const RICH_BLOCK=new Set(['H1','H2','H3','H4','P','BLOCKQUOTE','LI','FIGCAPTION','DD','DT']);
const isRich=el=>RICH_BLOCK.has(el.tagName)&&el.childElementCount>0&&[...el.children].every(c=>INLINE.has(c.tagName)&&![...c.children].some(g=>!INLINE.has(g.tagName)));
const ORIG_HTML={},ORIG_TEXT={};
/* Buttons and links whose only other children are icons or aria-hidden arrows: edit the words, keep the icon. */
const isIconLabel=el=>el.childElementCount>0&&/^(BUTTON|A|LABEL|SPAN)$/.test(el.tagName)&&[...el.children].every(c=>c.tagName.toLowerCase()==='svg'||c.getAttribute('aria-hidden')==='true')&&!!labelText(el);
const labelText=el=>[...el.childNodes].filter(n=>n.nodeType===3).map(n=>n.nodeValue).join(' ').replace(/\s+/g,' ').trim();
function setIconLabel(el,key,val){if(ORIG_TEXT['icon:'+key]===undefined)ORIG_TEXT['icon:'+key]=key;el.dataset.editOrig=key;el.dataset.editIcon='1';const nodes=[...el.childNodes].filter(n=>n.nodeType===3&&n.nodeValue.trim());if(!nodes.length)return;const first=nodes[0];const lead=/^\s/.test(first.nodeValue)?' ':'',trail=/\s$/.test(first.nodeValue)?' ':'';first.nodeValue=lead+val+trail;nodes.slice(1).forEach(n=>n.nodeValue='')}
const normInner=t=>t.replace(/[ \t]+/g,' ').replace(/ *\n */g,'\n').trim();
const escHtml=t=>t.replace(/[&<>]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[ch]));
/* Rich edits keep inline accents: only b/strong/em/i/small/span/br survive, without attributes. */
const KEEP=new Set(['B','STRONG','EM','I','SMALL','SPAN','BR']);
function cleanHtml(html){const box=document.createElement('div');box.innerHTML=html;
  [...box.querySelectorAll('*')].reverse().forEach(n=>{if(KEEP.has(n.tagName)){[...n.attributes].forEach(a=>n.removeAttribute(a.name))}else n.replaceWith(...n.childNodes)});
  return box.innerHTML.replace(/&nbsp;/g,' ').trim()}
function setEditedText(el,key,val){if(ORIG_HTML[key]===undefined)ORIG_HTML[key]=el.innerHTML;el.dataset.editOrig=key;
  if(typeof val==='object')el.innerHTML=val.html;else if(el.childElementCount||val.includes('\n'))el.innerHTML=escHtml(val).replace(/\n/g,'<br>');else el.textContent=val}
function restoreText(el){const key=el.dataset.editOrig;if(el.dataset.editIcon){setIconLabel(el,key,key);delete el.dataset.editOrig;delete el.dataset.editIcon;return}if(ORIG_HTML[key]!==undefined)el.innerHTML=ORIG_HTML[key];else el.textContent=key;delete el.dataset.editOrig}
function applySiteEdits(){
  const T=SITE_EDITS.text,I=SITE_EDITS.img;
  EDIT_ROOTS().forEach(root=>{if(!root)return;
    root.querySelectorAll('[data-edit-orig]').forEach(el=>{const k=el.dataset.editOrig;if(el.tagName==='IMG'||bgUrl(el)){if(!I[k]){el.tagName==='IMG'?el.src=k:el.style.backgroundImage=`url(${k})`;delete el.dataset.editOrig}}else if(T[k]===undefined)restoreText(el);else if(!el.isContentEditable)(el.dataset.editIcon?setIconLabel(el,k,T[k]):setEditedText(el,k,T[k]))});
    if(Object.keys(T).length)root.querySelectorAll('*').forEach(el=>{if(!el.isConnected||el.isContentEditable||el.dataset.editOrig)return;if(isIconLabel(el)){const t=labelText(el);if(T[t]!==undefined)setIconLabel(el,t,T[t]);return}if(el.childElementCount&&!isRich(el))return;const t=normText(el);if(t&&T[t]!==undefined)setEditedText(el,t,T[t])});
    if(Object.keys(I).length){root.querySelectorAll('img').forEach(img=>{const key=img.dataset.editOrig||img.getAttribute('src');if(I[key]&&img.getAttribute('src')!==I[key]){img.dataset.editOrig=key;img.src=I[key]}});
      root.querySelectorAll('[style*="background-image"]').forEach(el=>{const u=bgUrl(el);const key=el.dataset.editOrig||u;if(key&&I[key]&&u!==I[key]){el.dataset.editOrig=key;el.style.backgroundImage=`url(${I[key]})`}})}});
  const P=SITE_EDITS.pos;if(Object.keys(P).length)EDIT_ROOTS().forEach(root=>{if(!root)return;
    root.querySelectorAll('img').forEach(img=>{const p=P[img.getAttribute('src')];if(p)img.style.objectPosition=p});
    root.querySelectorAll('[style*="background-image"]').forEach(el=>{const p=P[bgUrl(el)];if(p)el.style.backgroundPosition=p})});
  if(siteEditing)markEditable()}

/* ---------- Finding what can be edited ---------- */
const NO_EDIT='#subnav,#subnav-more,#bar,#site-edit-bar,#site-edit-pop,.chips,#lines,.summary,.bk-times,.stepper,.detail-cta-bar,.case-summary-bar,#support,#support-sheet,.gather-list,.av-overview,.open-slot,[data-noedit],input,select,textarea,option,.info';
const FACTS='.archive-facts,.archive-tags,.bk-meta,#d-facts,#d-sub,#d-fomo,#d-tags,#d-badge,.scard .m';
function scriptOf(el){if(el.closest('#v-detail,#v-book'))return S.scenario;const card=el.closest('.archive-card,.bk-card,.scard,.slotcard');const hit=card&&card.querySelector('[onclick*="openDetail(\'"],[onclick*="holdFromList(\'"]');const m=hit&&hit.getAttribute('onclick').match(/\('([a-z0-9]+)'/);return m&&SCN[m[1]]?m[1]:null}
function editTarget(node){if(!node||!node.closest)return null;if(!EDIT_ROOTS().some(r=>r&&r.contains(node)))return null;
  const facts=node.closest(FACTS);if(facts){const id=scriptOf(facts);if(id)return{el:facts,kind:'scn',id}}
  if(node.closest(NO_EDIT))return null;
  let el=node,leaf=null;
  for(let i=0;i<4&&el&&el!==document.body;i++,el=el.parentElement){
    if(!leaf){if(el.tagName==='IMG')return{el,kind:'img'};
      if(bgUrl(el)&&(el.classList.contains('cover')||el.getAttribute('role')==='img'))return{el,kind:'bg'};
      if(!el.childElementCount&&normText(el)&&normText(el).length<600){leaf=el;continue}
      if(isIconLabel(el))return{el,kind:'icon'};
      if(isRich(el)&&normText(el).length<600)return{el,kind:'text'}}
    else if(isRich(el)&&normText(el).length<600)return{el,kind:'text'}}
  return leaf?{el:leaf,kind:'text'}:null}

/* Keyboard: every editable thing on the visible page joins the tab order while editing. */
function markEditable(){document.querySelectorAll('[data-edit-tab]').forEach(el=>{el.removeAttribute('tabindex');delete el.dataset.editTab});if(!siteEditing||editPreview)return;
  const view=visibleView($('side-cust'))||$('side-cust');const seen=new Set();
  view.querySelectorAll('*').forEach(n=>{if(!n.offsetParent)return;const t=editTarget(n);if(!t||seen.has(t.el))return;seen.add(t.el);if(t.el.tabIndex<0||!t.el.matches('a[href],button,input,select,textarea,[tabindex]')){t.el.tabIndex=0;t.el.dataset.editTab='1'}})}
document.addEventListener('keydown',e=>{if(!siteEditing||editPreview||(e.key!=='Enter'&&e.key!=='F2'))return;if(e.target.closest('[data-site-editing],#site-edit-bar,#site-edit-pop,#modal'))return;const t=editTarget(e.target);if(!t||t.el!==e.target)return;e.preventDefault();e.stopPropagation();openEditor(t)},true);
document.addEventListener('focusin',e=>{if(siteEditing&&!editPreview&&e.target.dataset&&e.target.dataset.editTab)showHover(editTarget(e.target))});

/* ---------- Hover outline ---------- */
const hoverBox=document.createElement('div');hoverBox.id='site-edit-hover';hoverBox.hidden=true;hoverBox.innerHTML='<span></span>';document.body.append(hoverBox);
const HOVER_LABEL={text:'Sửa chữ',icon:'Sửa chữ trên nút',img:'Đổi ảnh',bg:'Đổi ảnh',scn:'Sửa thông số kịch bản'};
function showHover(t){if(!t||editPreview){hoverBox.hidden=true;return}const r=t.el.getBoundingClientRect();if(!r.width||!r.height){hoverBox.hidden=true;return}
  Object.assign(hoverBox.style,{left:r.left-4+'px',top:r.top-4+'px',width:r.width+8+'px',height:r.height+8+'px'});hoverBox.querySelector('span').textContent=HOVER_LABEL[t.kind];hoverBox.hidden=false}
document.addEventListener('mouseover',e=>{if(!siteEditing)return;if(document.querySelector('[data-site-editing]'))return;showHover(editTarget(e.target))});
window.addEventListener('scroll',()=>{if(siteEditing)hoverBox.hidden=true},{passive:true});

/* ---------- Click to edit (capture, so links and buttons do not fire) ---------- */
function openEditor(t){hoverBox.hidden=true;if(t.kind==='icon')editIconLabel(t.el);else if(t.kind==='text')editText(t.el);else if(t.kind==='scn')openScnForm(t);else openImagePicker(t)}
document.addEventListener('click',e=>{if(!siteEditing||editPreview)return;if(e.target.closest('[data-site-editing],#site-edit-pop'))return;const t=editTarget(e.target);if(!t)return;
  e.preventDefault();e.stopPropagation();openEditor(t)},true);

function editText(el){const key=el.dataset.editOrig||normText(el);const before=el.innerHTML,startText=normInner(el.innerText),rich=el.childElementCount>0,startHtml=rich?cleanHtml(before):null;
  if(!el.dataset.editOrig){ORIG_TEXT[key]=startText;if(ORIG_HTML[key]===undefined)ORIG_HTML[key]=before}
  el.dataset.siteEditing='1';el.setAttribute('contenteditable','plaintext-only');if(el.contentEditable!=='plaintext-only')el.setAttribute('contenteditable','true');
  el.focus();const sel=getSelection(),rg=document.createRange();rg.selectNodeContents(el);rg.collapse(false);sel.removeAllRanges();sel.addRange(rg);
  const finish=commit=>{el.removeEventListener('keydown',onKey);el.removeEventListener('blur',onBlur);el.removeAttribute('contenteditable');delete el.dataset.siteEditing;
    const val=normInner(el.innerText),html=rich?cleanHtml(el.innerHTML):null;
    el.innerHTML=before;
    if(!commit||!val||(val===startText&&html===startHtml))return;
    const prev=SITE_EDITS.text[key],next=rich?{html,text:val}:val;
    editHistory.push({type:'text',key,prev});
    const origHtml=ORIG_HTML[key]!==undefined?cleanHtml(ORIG_HTML[key]):null;
    if(val===ORIG_TEXT[key]&&(!rich||html===origHtml))delete SITE_EDITS.text[key];else{SITE_EDITS.text[key]=next;setEditedText(el,key,next)}
    saveEdits();applySiteEdits();updateEditBar();toast('Đã sửa chữ');el.focus()};
  const onKey=ev=>{if(ev.key==='Enter'&&!ev.shiftKey){ev.preventDefault();finish(true)}else if(ev.key==='Escape'){ev.preventDefault();ev.stopPropagation();finish(false)}};
  const onBlur=()=>finish(true);
  el.addEventListener('keydown',onKey);el.addEventListener('blur',onBlur)}

function editIconLabel(el){const key=el.dataset.editOrig||labelText(el);const start=labelText(el);
  const nodes=[...el.childNodes].filter(n=>n.nodeType===3&&n.nodeValue.trim());const span=document.createElement('span');span.dataset.siteEditing='1';span.textContent=start;nodes[0].replaceWith(span);nodes.slice(1).forEach(n=>n.nodeValue='');
  span.setAttribute('contenteditable','plaintext-only');if(span.contentEditable!=='plaintext-only')span.setAttribute('contenteditable','true');span.focus();const rg=document.createRange();rg.selectNodeContents(span);rg.collapse(false);const sel=getSelection();sel.removeAllRanges();sel.addRange(rg);
  const finish=commit=>{span.removeEventListener('keydown',onKey);span.removeEventListener('blur',onBlur);const val=span.textContent.replace(/\s+/g,' ').trim();span.replaceWith(document.createTextNode(' '+start+' '));
    if(!commit||!val||val===start)return;const prev=SITE_EDITS.text[key];editHistory.push({type:'text',key,prev});if(val===key)delete SITE_EDITS.text[key];else{SITE_EDITS.text[key]=val;setIconLabel(el,key,val)}
    saveEdits();applySiteEdits();updateEditBar();toast('Đã sửa chữ trên nút');el.focus()};
  const onKey=ev=>{ev.stopPropagation();if(ev.key==='Enter'){ev.preventDefault();finish(true)}else if(ev.key==='Escape'){ev.preventDefault();finish(false)}};
  const onBlur=()=>finish(true);span.addEventListener('keydown',onKey);span.addEventListener('blur',onBlur);span.addEventListener('click',e=>e.stopPropagation())}

/* ---------- Script facts: price, players, duration ---------- */
/* Genres every script can use, plus whatever scripts already carry. */
const allGenres=()=>[...new Set([...(typeof MAIN_GENRES!=='undefined'?MAIN_GENRES:[]),...GENRES,...Object.values(SCN).flatMap(c=>c.tags||[])])];
function openScnForm(t){popTarget=t;const c=SCN[t.id];const tags=c.tags||[];
  pop.setAttribute('aria-label','Sửa thông số kịch bản');
  pop.innerHTML=`<div class="sep-head"><b>${escapeText(c.name)}</b><button type="button" class="sep-x" onclick="closeImagePicker()" aria-label="Đóng">×</button></div>
  <form class="sep-form" onsubmit="saveScnForm(event)" novalidate>${SCN_FIELDS.map(([f,l])=>`<label>${l}<input name="${f}" type="number" inputmode="decimal" min="0" step="${f.startsWith('price')?1000:f.startsWith('dur')?0.5:1}" value="${c[f]}" ${f.startsWith('price')?`oninput="this.nextElementSibling.textContent=this.value?'= '+vnd(+this.value):''"`:''}>${f.startsWith('price')?`<small class="sep-fmt">= ${vnd(c[f])}</small>`:''}</label>`).join('')}
  ${SCN_META.map(([f,l,lo,hi])=>`<label>${l}<input name="${f}" type="number" inputmode="numeric" min="${lo}" max="${hi}" step="1" value="${c[f]??lo}"></label>`).join('')}
  <label class="sep-wide">Nhãn nổi bật<input name="badge" value="${escapeText(c.badge||'')}" placeholder="Ví dụ: Top 1 suy luận logic" maxlength="40"></label>
  <fieldset class="sep-wide sep-tags"><legend>Thể loại <small>(chọn 1 đến 4)</small></legend>${allGenres().map(g=>`<label class="sep-tag"><input type="checkbox" name="tag" value="${escapeText(g)}" ${tags.includes(g)?'checked':''}><span>${escapeText(g)}</span></label>`).join('')}
    <label class="sep-wide sep-newtag">Thể loại mới<input name="newtag" placeholder="Ví dụ: Tình cảm" maxlength="30"></label></fieldset>
  <p class="sep-err" id="sep-err" hidden></p><p class="sep-note">Áp dụng cho mọi thẻ, trang chi tiết, bộ lọc thể loại và form đặt lịch sau khi đăng. ${(()=>{const n=S.slots.filter(s=>s.sc===t.id&&people(s)>0&&!s.ended).length;return n?`${n} nhóm đang gom kịch bản này: báo giá mới cho họ trong nhóm chat.`:'Chưa có nhóm nào đang gom kịch bản này.'})()}</p>
  <div class="sep-actions"><button type="button" class="ubtn" onclick="closeImagePicker()">Huỷ</button><button type="submit" class="ubtn primary">Lưu</button></div></form>`;
  placePop(t.el);pop.querySelector('input').focus()}
const SCN_ALL=()=>[...SCN_FIELDS.map(([k])=>k),'diff','horror','age','badge','tags'];
function saveScnForm(e){e.preventDefault();const id=popTarget.id,f=e.target,v=Object.fromEntries(SCN_FIELDS.map(([k])=>[k,Number(f.elements[k].value)]));
  SCN_META.forEach(([k])=>v[k]=Number(f.elements[k].value));v.badge=f.elements.badge.value.trim();
  const nt=f.elements.newtag.value.trim();v.tags=[...f.querySelectorAll('input[name="tag"]:checked')].map(x=>x.value);if(nt&&!v.tags.includes(nt))v.tags.push(nt);
  const bad=SCN_META.find(([k,,lo,hi])=>!(Number.isInteger(v[k])&&v[k]>=lo&&v[k]<=hi));
  const err=SCN_FIELDS.some(([k])=>!(v[k]>0))?'Giá, số người và thời lượng phải là số lớn hơn 0.':v.min>v.max?'Số người tối thiểu không được lớn hơn tối đa.':v.durMin>v.durMax?'Thời lượng "từ" không được lớn hơn "đến".':bad?`${bad[1]}: nhập số nguyên từ ${bad[2]} đến ${bad[3]}.`:!v.tags.length?'Chọn ít nhất 1 thể loại.':v.tags.length>4?'Chọn tối đa 4 thể loại để thẻ không quá dài.':v.priceNight<v.priceDay?'Giá từ 20h thường không thấp hơn giá ban ngày. Kiểm tra lại.':'';
  if(err&&!(err.startsWith('Giá từ 20h')&&$('sep-err').dataset.warned)){$('sep-err').textContent=err+(err.startsWith('Giá từ 20h')?' Bấm Lưu lần nữa để giữ.':'');$('sep-err').hidden=false;if(err.startsWith('Giá từ 20h'))$('sep-err').dataset.warned='1';return}
  const c=SCN[id];editHistory.push({type:'scn',key:id,prev:SITE_EDITS.scn[id]?JSON.parse(JSON.stringify(SITE_EDITS.scn[id])):undefined,was:Object.fromEntries(SCN_ALL().map(k=>[k,Array.isArray(c[k])?[...c[k]]:c[k]]))});
  if(!v.badge)v.badge='';Object.assign(c,v);if(!c.badge)delete c.badge;
  const changed=Object.fromEntries(SCN_ALL().filter(k=>JSON.stringify(v[k]??'')!==JSON.stringify(SCN_ORIG[id][k]??'')).map(k=>[k,v[k]]));
  if(Object.keys(changed).length)SITE_EDITS.scn[id]=changed;else delete SITE_EDITS.scn[id];
  closeImagePicker();saveEdits();render();updateEditBar();toast('Đã sửa thông số '+c.name)}
function placePop(anchor){pop.hidden=false;const r=anchor.getBoundingClientRect(),w=Math.min(400,innerWidth-24);
  pop.style.width=w+'px';pop.style.left=Math.max(12,Math.min(r.left,innerWidth-w-12))+'px';pop.style.top=Math.max((bar.offsetHeight||56)+8,Math.min(r.top,innerHeight-pop.offsetHeight-12))+'px'}

/* ---------- Image picker ---------- */
const LIBRARY=[...Object.keys(COVERS).map(k=>({src:`assets/covers/${k}.jpg`,label:SCN[k]?SCN[k].name:k})),{src:'assets/covers/group.jpg',label:'Banner nhóm'},{src:'assets/illustrations/story-theatre.webp',label:'Sân khấu giấy'},{src:'assets/illustrations/story-archive.webp',label:'Kho hồ sơ'},{src:'assets/poster-menu-x-kbs.webp',label:'Poster menu'}];
const pop=document.createElement('div');pop.id='site-edit-pop';pop.hidden=true;pop.setAttribute('role','dialog');pop.setAttribute('aria-label','Đổi ảnh');document.body.append(pop);
let popTarget=null;
function openImagePicker(t){popTarget=t;const cur=t.kind==='img'?t.el.getAttribute('src'):bgUrl(t.el);
  pop.innerHTML=`<div class="sep-head"><b>Đổi ảnh</b><button type="button" class="sep-x" onclick="closeImagePicker()" aria-label="Đóng">×</button></div>
  <div class="sep-cur"><img src="${cur}" alt="Ảnh hiện tại"></div>
  <label class="ubtn primary sep-up">Tải ảnh lên<input type="file" accept="image/*" onchange="pickUpload(this)"></label>
  <p class="sep-hint">${aspectHint(t)}</p>
  <p class="sep-lib-t">Hoặc chọn từ thư viện</p>
  <div class="sep-lib">${LIBRARY.map((a,i)=>`<button type="button" onclick="pickLibrary(${i})"><img src="${a.src}" alt=""><span>${escapeText(a.label)}</span></button>`).join('')}</div>`;
  pop.setAttribute('aria-label','Đổi ảnh');placePop(t.el);pop.querySelector('.sep-up input').focus()}
function aspectHint(t){const r=t.el.getBoundingClientRect();const ratio=r.width&&r.height?r.width/r.height:0;
  const shape=!ratio?'':ratio<0.9?'dọc (khoảng 4:5)':ratio>1.3?'ngang (khoảng 3:2)':'gần vuông';
  return `Khung này đang ${Math.round(r.width)}×${Math.round(r.height)}px${shape?', ảnh '+shape:''}. Nên dùng ảnh rộng ít nhất ${Math.max(800,Math.round(r.width*2))}px để nét trên điện thoại.`}
/* Preview before applying: frame vs image orientation, resolution, and a focal point for the crop. */
let previewPos='50% 50%';
function previewImage(src){const t=popTarget;if(!t)return;const r=t.el.getBoundingClientRect(),frame=r.width/r.height||1;const im=new Image();
  im.onload=()=>{const ratio=im.naturalWidth/im.naturalHeight,mismatch=Math.abs(Math.log(ratio/frame))>0.35,small=im.naturalWidth<Math.min(1600,r.width*2);
    const vertical=ratio<frame;previewPos='50% 50%';
    const warn=[mismatch?`Ảnh ${ratio<1?'dọc':'ngang'} (${im.naturalWidth}×${im.naturalHeight}) đặt vào khung ${frame<1?'dọc':'ngang'} sẽ bị cắt ${vertical?'trên dưới':'hai bên'}. Chọn phần cần giữ:`:'',small?`Ảnh chỉ rộng ${im.naturalWidth}px, có thể mờ trên màn lớn.`:''].filter(Boolean);
    const opts=vertical?[['Trên','50% 0%'],['Giữa','50% 50%'],['Dưới','50% 100%']]:[['Trái','0% 50%'],['Giữa','50% 50%'],['Phải','100% 50%']];
    pop.innerHTML=`<div class="sep-head"><b>Xem trước</b><button type="button" class="sep-x" onclick="closeImagePicker()" aria-label="Đóng">×</button></div>
    <div class="sep-frame" style="aspect-ratio:${frame.toFixed(3)}"><img id="sep-prev" src="${src}" alt="Xem trước trong khung" style="object-position:${previewPos}"></div>
    ${warn.length?warn.map(w=>`<p class="sep-warn" role="note">${w}</p>`).join(''):'<p class="sep-hint">Ảnh hợp khung này.</p>'}
    ${mismatch?`<div class="sep-focus" role="group" aria-label="Phần giữ lại">${opts.map(([l,v],i)=>`<button type="button" class="ubtn ${i===1?'primary':''}" aria-pressed="${i===1}" onclick="setFocus(this,'${v}')">${l}</button>`).join('')}</div>`:''}
    <div class="sep-actions"><button type="button" class="ubtn" onclick="openImagePicker(popTarget)">Chọn ảnh khác</button><button type="button" class="ubtn primary" id="sep-apply">Dùng ảnh này</button></div>`;
    $('sep-apply').onclick=()=>{SITE_EDITS.pos[src]=previewPos;setImage(src)};placePop(t.el);$('sep-apply').focus()};
  im.onerror=()=>toast('Không mở được ảnh này. Chọn ảnh khác.');im.src=src}
function setFocus(btn,v){previewPos=v;$('sep-prev').style.objectPosition=v;btn.parentElement.querySelectorAll('button').forEach(b=>{const on=b===btn;b.classList.toggle('primary',on);b.setAttribute('aria-pressed',String(on))})}
function closeImagePicker(){const back=popTarget&&popTarget.el;pop.hidden=true;popTarget=null;if(back&&siteEditing&&document.contains(back)&&back.tabIndex>=0)back.focus()}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!pop.hidden)closeImagePicker()});
document.addEventListener('mousedown',e=>{if(!pop.hidden&&!pop.contains(e.target))closeImagePicker()});
function pickLibrary(i){previewImage(LIBRARY[i].src)}
function pickUpload(input){const f=input.files&&input.files[0];if(!f)return;const rd=new FileReader();rd.onload=()=>previewImage(rd.result);rd.readAsDataURL(f)}
function setImage(src){const t=popTarget;if(!t)return;const el=t.el;const key=el.dataset.editOrig||(t.kind==='img'?el.getAttribute('src'):bgUrl(el));
  const coverKey=Object.keys(COVERS).find(k=>COVERS[k]===key||(SITE_EDITS.cover[k]&&SITE_EDITS.cover[k].from===key));
  if(coverKey){const prev=SITE_EDITS.cover[coverKey];editHistory.push({type:'cover',key:coverKey,prev:prev?{...prev}:undefined});SITE_EDITS.cover[coverKey]={from:prev?prev.from:COVERS[coverKey],to:src};COVERS[coverKey]=src}
  else{editHistory.push({type:'img',key,prev:SITE_EDITS.img[key]});SITE_EDITS.img[key]=src}
  closeImagePicker();saveEdits();render();updateEditBar();toast('Đã đổi ảnh')}

/* ---------- Undo, reset ---------- */
function undoEdit(){const h=editHistory.pop();if(!h)return;
  if(h.type==='scn'){Object.assign(SCN[h.key],h.was);if(h.prev)SITE_EDITS.scn[h.key]=h.prev;else delete SITE_EDITS.scn[h.key]}
  else if(h.type==='cover'){if(h.prev){SITE_EDITS.cover[h.key]=h.prev;COVERS[h.key]=h.prev.to}else{COVERS[h.key]=SITE_EDITS.cover[h.key].from;delete SITE_EDITS.cover[h.key]}}
  else{const bag=SITE_EDITS[h.type];if(h.prev===undefined)delete bag[h.key];else bag[h.key]=h.prev}
  if(h.type==='img')document.querySelectorAll('[data-edit-orig]').forEach(el=>{if(el.dataset.editOrig===h.key&&!SITE_EDITS.img[h.key]){el.tagName==='IMG'?el.src=h.key:el.style.backgroundImage=`url(${h.key})`;delete el.dataset.editOrig}});
  saveEdits();render();applySiteEdits();updateEditBar();toast('Đã hoàn tác')}
function resetSiteEdits(){Object.entries(SITE_EDITS.cover).forEach(([k,v])=>{COVERS[k]=v.from});
  document.querySelectorAll('[data-edit-orig]').forEach(el=>{const k=el.dataset.editOrig;if(el.tagName==='IMG'){el.src=k;delete el.dataset.editOrig}else if(bgUrl(el)){el.style.backgroundImage=`url(${k})`;delete el.dataset.editOrig}else restoreText(el)});
  Object.entries(SCN_ORIG).forEach(([k,v])=>SCN[k]&&Object.assign(SCN[k],v));
  SITE_EDITS.text={};SITE_EDITS.img={};SITE_EDITS.cover={};SITE_EDITS.scn={};SITE_EDITS.pos={};EDIT_EXTRA.forEach(k=>SITE_EDITS[k]={});document.querySelectorAll('#side-cust img[style*="object-position"]').forEach(i=>i.style.objectPosition='');editHistory.length=0;try{localStorage.removeItem(EDIT_STORE);localStorage.removeItem(DRAFT_STORE)}catch(e){}PUBLISHED=serialEdits();
  closeModal();render();renderCmsEditCard();updateEditBar();toast('Đã khôi phục nội dung gốc')}

/* ---------- Toolbar and entry point ---------- */
const PAGES_EDIT=[['home','Trang chủ'],['city','Màn chọn thành phố'],['list','Khám phá'],...Object.values(SCN).filter(c=>!c.hidden).map(c=>['detail:'+c.id,'Kịch bản · '+c.name]),['booking','Đặt lịch'],['book1','Form đặt lịch · chọn giờ'],['book2','Form đặt lịch · giữ chỗ'],['news','Tin tức'],...NEWS.map(n=>['post:'+n.id,'Bài tin · '+n.title]),['about','Về chúng tôi'],['policy','Cọc và huỷ'],['gms','Người dẫn'],['faq','Hỏi đáp'],['lookup','Tra cứu']];
const bar=document.createElement('div');bar.id='site-edit-bar';bar.hidden=true;bar.setAttribute('role','toolbar');bar.setAttribute('aria-label','Sửa trực tiếp');
bar.innerHTML=`<b class="seb-title">Sửa trực tiếp</b><label class="seb-page"><span class="sr">Trang đang sửa</span><select id="seb-page" onchange="editGoto(this.value)">${PAGES_EDIT.map(([v,l])=>`<option value="${v}">${escapeText(l)}</option>`).join('')}</select></label>
<span class="seb-hint" id="seb-hint">Rê chuột vào chữ hoặc ảnh rồi bấm để sửa. Enter lưu, Esc huỷ.</span>
<span class="seb-count" id="seb-count" aria-live="polite"></span>
<button type="button" class="ubtn" id="seb-undo" onclick="undoEdit()">Hoàn tác</button>
<button type="button" class="ubtn" id="seb-preview" aria-pressed="false" onclick="toggleEditPreview()">Xem như khách</button>
<button type="button" class="ubtn primary" id="seb-publish" onclick="publishEdits()">Đăng thay đổi</button>
<button type="button" class="ubtn" onclick="exitSiteEditing()">Xong</button>`;
document.body.append(bar);
function syncEditBarHeight(){if(!bar.hidden)document.body.style.setProperty('--seb-h',bar.offsetHeight+'px')}
window.addEventListener('resize',syncEditBarHeight);
function draftDiff(){const P=JSON.parse(PUBLISHED||'{}'),D=JSON.parse(serialEdits());let n=0;['text','img','scn','pos','cover',...EDIT_EXTRA].forEach(k=>{const a=P[k]||{},b=D[k]||{};new Set([...Object.keys(a),...Object.keys(b)]).forEach(x=>{if(JSON.stringify(a[x])!==JSON.stringify(b[x]))n++})});return n}
function updateEditBar(){syncEditBarHeight();const n=draftDiff();$('seb-publish').disabled=!n;$('seb-publish').textContent=n?`Đăng thay đổi (${n})`:'Đăng thay đổi';$('seb-count').textContent=n?`${n} thay đổi chưa đăng`:'Không có thay đổi chờ đăng';$('seb-undo').disabled=!editHistory.length}
function closeGateForEdit(){if(!$('city-gate').hidden){$('city-gate').hidden=true;document.body.classList.remove('city-pick');document.body.style.overflow=''}}
function editGoto(v){if(v==='city'){openCityGate();applySiteEdits();markEditableIn($('city-gate'));return}closeGateForEdit();
  if(v.startsWith('detail:'))openDetail(v.slice(7));else if(v.startsWith('post:'))openPost(v.slice(5));else if(v==='book1')startBooking(S.scenario||'nyc');
  else if(v==='book2'){const sc0=S.scenario||'nyc';const sl=S.slots.find(x=>x.sc===sc0&&!x.ended&&!isCa(x)&&fit(x,S.n).ok)||S.slots.find(x=>!x.ended&&!isCa(x)&&fit(x,S.n).ok);if(sl)holdFromList(sl.sc,sl.id)}else go(v)}
function markEditableIn(root){root.querySelectorAll('*').forEach(n=>{const t=editTarget(n);if(t&&t.el===n&&!n.matches('a[href],button,input,select,textarea,[tabindex]')){n.tabIndex=0;n.dataset.editTab='1'}})}
function toggleEditPreview(){editPreview=!editPreview;markEditable();$('seb-preview').setAttribute('aria-pressed',String(editPreview));$('seb-preview').textContent=editPreview?'Quay lại sửa':'Xem như khách';document.body.classList.toggle('site-edit-preview',editPreview);hoverBox.hidden=true;$('seb-hint').textContent=editPreview?'Đang xem như khách: bấm sẽ điều hướng bình thường.':'Rê chuột vào chữ hoặc ảnh rồi bấm để sửa. Enter lưu, Esc huỷ.'}
function enterSiteEditing(){if(!S.city){S.city='hcm';document.body.classList.remove('city-pick');$('city-gate').hidden=true;document.body.style.overflow=''}
  siteEditing=true;editPreview=false;editHistory.length=0;
  try{const d=localStorage.getItem(DRAFT_STORE);if(d)loadEditState(JSON.parse(d))}catch(e){}document.body.classList.add('site-editing');document.body.classList.remove('site-edit-preview');bar.hidden=false;setSide('cust');go('home');$('seb-page').value='home';updateEditBar();bar.querySelector('select').focus()}
function exitSiteEditing(force){const n=draftDiff();
  if(n&&!force){modal('Còn thay đổi chưa đăng',`<p style="color:#C9CDD6;font-size:13.5px">${n} thay đổi mới chỉ là bản nháp, khách chưa thấy. Đăng ngay, giữ bản nháp để sửa tiếp lần sau, hoặc bỏ.</p>`,`<button class="ubtn danger" onclick="closeModal();discardDraft()">Bỏ thay đổi</button><button class="ubtn" onclick="closeModal();publishEdits(true)">Đăng và thoát</button><button class="ubtn primary" data-autofocus onclick="closeModal();exitSiteEditing('keep')">Giữ bản nháp</button>`);return}
  siteEditing=false;markEditable();document.body.classList.remove('site-editing','site-edit-preview');bar.hidden=true;hoverBox.hidden=true;closeImagePicker();
  if(force==='keep'){loadEditState(JSON.parse(PUBLISHED))}
  setSide('admin');go('cms');toast(force==='keep'?'Đã giữ bản nháp. Web vẫn dùng bản đã đăng.':force==='published'?'Đã đăng thay đổi lên web (demo: lưu trong trình duyệt này)':'Đã thoát chế độ sửa')}
/* Publishing: the draft becomes what customers see. Price changes say who is affected. */
function publishEdits(thenExit){const n=draftDiff();if(!n){if(thenExit)exitSiteEditing('published');return}
  const P=JSON.parse(PUBLISHED||'{}').scn||{};const hit=Object.keys(SITE_EDITS.scn).concat(Object.keys(P)).filter((k,i,a)=>a.indexOf(k)===i&&JSON.stringify(P[k])!==JSON.stringify(SITE_EDITS.scn[k])).map(k=>{const g=S.slots.filter(s=>s.sc===k&&people(s)>0&&!s.ended).length;return g?`<li>${escapeText(SCN[k].name)}: ${g} nhóm đang gom hoặc đã giữ chỗ sẽ thấy giá mới; nhắn họ trong nhóm chat.</li>`:''}).join('');
  modal(`Đăng ${n} thay đổi?`,`<p style="color:#C9CDD6;font-size:13.5px">Khách thấy ngay sau khi đăng.</p>${changeList()}${hit?`<ul class="pub-warn">${hit}</ul>`:''}`,`<button class="ubtn" onclick="closeModal()">Chưa đăng</button><button class="ubtn primary" onclick="doPublish(${thenExit?1:0})">Đăng</button>`)}
/* What the publish will change, old → new, in words an admin can check. */
/* Show the part that changed, centred on the first difference, with the change marked. */
function diffPair(a,b){let i=0;while(i<a.length&&i<b.length&&a[i]===b[i])i++;let ea=a.length,eb=b.length;while(ea>i&&eb>i&&a[ea-1]===b[eb-1]){ea--;eb--}
  const pad=24,from=Math.max(0,i-pad),cut=(t,end)=>`${from>0?'…':''}${escapeText(t.slice(from,i))}${t.slice(i,end)?`<mark>${escapeText(t.slice(i,end))}</mark>`:''}${escapeText(t.slice(end,end+pad))}${end+pad<t.length?'…':''}`;
  return `<span class="diff-old">“${cut(a,ea)}”</span><span class="diff-new">“${cut(b,eb)}”</span>`}
function changeList(){const P=JSON.parse(PUBLISHED||'{}'),D=JSON.parse(serialEdits()),rows=[];const cut=t=>{t=String(typeof t==='object'&&t?t.text:t??'');return escapeText(t.length>60?t.slice(0,57)+'…':t)};
  const keys=k=>new Set([...Object.keys(P[k]||{}),...Object.keys(D[k]||{})]);
  keys('text').forEach(x=>{const a=(P.text||{})[x],b=(D.text||{})[x];if(JSON.stringify(a)!==JSON.stringify(b))rows.push(`<li><span>Chữ</span>${diffPair(String(typeof a==='object'&&a?a.text:a??x),String(typeof b==='object'&&b?b.text:b??x))}</li>`)});
  keys('cover').forEach(x=>{if(JSON.stringify((P.cover||{})[x])!==JSON.stringify((D.cover||{})[x]))rows.push(`<li><span>Ảnh bìa</span>${escapeText(SCN[x]?SCN[x].name:x)}</li>`)});
  keys('img').forEach(x=>{if((P.img||{})[x]!==(D.img||{})[x])rows.push(`<li><span>Ảnh</span>${escapeText(x.startsWith('data:')?'ảnh tải lên':x.split('/').pop())} → ${escapeText(((D.img||{})[x]||'ảnh gốc').startsWith('data:')?'ảnh tải lên':((D.img||{})[x]||'ảnh gốc').split('/').pop())}</li>`)});
  const lbl={priceDay:'Giá ngày',priceNight:'Giá từ 20h',min:'Tối thiểu',max:'Tối đa',durMin:'Thời lượng từ',durMax:'Thời lượng đến',diff:'Độ khó',horror:'Kinh dị',age:'Độ tuổi',badge:'Nhãn',tags:'Thể loại'};
  keys('scn').forEach(x=>{const a={...SCN_ORIG[x],...((P.scn||{})[x]||{})},b={...SCN_ORIG[x],...((D.scn||{})[x]||{})};const show=(f,val)=>f.startsWith('price')?vnd(val):Array.isArray(val)?val.join(', '):(val===''||val==null?'(trống)':val);Object.keys(lbl).forEach(f=>{if(JSON.stringify(a[f]??'')!==JSON.stringify(b[f]??''))rows.push(`<li><span>${escapeText(SCN[x].name)}</span>${lbl[f]}: ${escapeText(String(show(f,a[f])))} → ${escapeText(String(show(f,b[f])))}</li>`)})});
  keys('pos').forEach(x=>{if((P.pos||{})[x]!==(D.pos||{})[x]&&!rows.length)rows.push('<li><span>Ảnh</span>đổi phần ảnh được giữ khi cắt</li>')});
  return rows.length?`<ul class="pub-list">${rows.join('')}</ul>`:''}
function doPublish(thenExit){try{localStorage.setItem(EDIT_STORE,serialEdits());localStorage.removeItem(DRAFT_STORE)}catch(e){toast('Không lưu được trong trình duyệt này.')}
  PUBLISHED=serialEdits();editHistory.length=0;closeModal();updateEditBar();if(thenExit)exitSiteEditing('published');else toast('Đã đăng thay đổi lên web')}
function discardDraft(){try{localStorage.removeItem(DRAFT_STORE)}catch(e){}loadEditState(JSON.parse(PUBLISHED));editHistory.length=0;exitSiteEditing('discard')}
/* Swap the whole edit state (draft ↔ published) without touching storage. */
function loadEditState(o){EDIT_EXTRA.forEach(k=>SITE_EDITS[k]={...(o[k]||{})});Object.keys(COVERS_ORIG).forEach(k=>COVERS[k]=COVERS_ORIG[k]);Object.entries(SCN_ORIG).forEach(([k,v])=>SCN[k]&&Object.assign(SCN[k],v));
  document.querySelectorAll('[data-edit-orig]').forEach(el=>{const k=el.dataset.editOrig;if(el.tagName==='IMG'){el.src=k;delete el.dataset.editOrig}else if(bgUrl(el)){el.style.backgroundImage=`url(${k})`;delete el.dataset.editOrig}else restoreText(el)});
  document.querySelectorAll('#side-cust img[style*="object-position"]').forEach(i=>i.style.objectPosition='');
  SITE_EDITS.text={...(o.text||{})};SITE_EDITS.img={...(o.img||{})};SITE_EDITS.scn={...(o.scn||{})};SITE_EDITS.pos={...(o.pos||{})};SITE_EDITS.cover={};
  Object.entries(o.cover||{}).forEach(([k,v])=>{if(COVERS[k]!==undefined){SITE_EDITS.cover[k]={from:COVERS_ORIG[k],to:v.to||v};COVERS[k]=SITE_EDITS.cover[k].to}});
  Object.entries(SITE_EDITS.scn).forEach(([k,v])=>SCN[k]&&Object.assign(SCN[k],v));render();applySiteEdits();if(siteEditing)updateEditBar()}

function renderCmsEditCard(){let card=$('cms-edit-card');if(!card){card=document.createElement('section');card.className='panel';card.id='cms-edit-card';$('v-cms').querySelector('.board > div').prepend(card)}
  const n=editCount();
  card.innerHTML=`<div class="hd"><div><h2>Sửa trực tiếp trên web</h2><div class="d">Mở trang khách, rê chuột vào chữ, ảnh hoặc dòng thông số kịch bản (giá, số người, thời lượng) rồi bấm để sửa. Lịch chơi sửa ở Hàng đợi và Lịch DM.</div></div><button class="ubtn primary" onclick="enterSiteEditing()">Mở chế độ sửa</button></div>
  <div class="bd" style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap"><span style="color:#C9CDD6;font-size:13.5px">${n?`${n} thay đổi đã đăng trên web.`:'Web đang dùng nội dung gốc.'}${(()=>{try{return localStorage.getItem(DRAFT_STORE)?' Có bản nháp chưa đăng: mở chế độ sửa để xem.':''}catch(e){return ''}})()}</span>${n?`<button class="ubtn" onclick="modal('Khôi phục nội dung gốc','<p style=&quot;color:#C9CDD6;font-size:13.5px&quot;>Bỏ ${n} thay đổi chữ và ảnh đã sửa trực tiếp. Không hoàn tác được.</p>','<button class=&quot;ubtn&quot; onclick=&quot;closeModal()&quot;>Huỷ</button><button class=&quot;ubtn primary&quot; onclick=&quot;resetSiteEdits()&quot;>Khôi phục</button>')">Khôi phục nội dung gốc</button>`:''}</div>`}

const renderBeforeEditor=render;
render=function(animate){renderBeforeEditor(animate);applySiteEdits();if(S.side==='admin'&&S.view==='cms')renderCmsEditCard()};
const goBeforeEditor=go;
go=function(v){goBeforeEditor(v);applySiteEdits();if(siteEditing){const sel=$('seb-page');const want=v==='detail'?'detail:'+S.scenario:v;if([...sel.options].some(o=>o.value===want))sel.value=want}};
PUBLISHED=serialEdits();
applySiteEdits();

/* =================== Venue info, pages and script facts (2026-10-25) =================== */

/* ---------- One place for venue info; every mention on the site follows it ---------- */
const VENUE_STORE='kbs-venue-v1';
const venueDefaults=()=>Object.fromEntries(Object.entries(LOCATIONS).map(([k,l])=>[k,(l.facilities||[]).map(f=>({...f}))]));
const VENUE_ORIG={hotline:'0989 896 833',messenger:'https://m.me/',zalo:'0989 896 833',hours:'09:00 đến 23:00',locs:venueDefaults()};
const normalizeVenueLocs=locs=>Object.fromEntries(Object.keys(LOCATIONS).map(k=>{const value=locs?.[k],fallback=VENUE_ORIG.locs[k];let facilities=Array.isArray(value)?value:value?.facilities;if(!facilities&&value?.name)facilities=[{...(fallback[0]||{}),id:k+'-legacy',name:value.name,address:value.address||fallback[0]?.address||'',npc:false,costume:false},...fallback.slice(1)];if(!facilities?.length)facilities=fallback;return[k,facilities.map((f,i)=>({id:(String(f.id||`${k}-branch-${i+1}`).replace(/[^a-zA-Z0-9_-]/g,'')||`${k}-branch-${i+1}`),name:String(f.name||''),address:String(f.address||''),npc:!!f.npc,costume:!!f.costume}))]}));
let VENUE=JSON.parse(JSON.stringify(VENUE_ORIG));
try{const v=JSON.parse(localStorage.getItem(VENUE_STORE)||'null');if(v)VENUE={...VENUE,...v,locs:normalizeVenueLocs(v.locs)}}catch(e){}
let VENUE_FORM=JSON.parse(JSON.stringify(VENUE));
const digits=t=>String(t).replace(/\D/g,'');
/* Every value a field has had this session, so static text changed earlier still follows a later change. */
const VENUE_SEEN={hotline:new Set([VENUE_ORIG.hotline,VENUE.hotline]),hours:new Set([VENUE_ORIG.hours,VENUE.hours])};
function applyVenueData(){Object.entries(VENUE.locs).forEach(([k,facilities])=>{if(!LOCATIONS[k])return;LOCATIONS[k].facilities=facilities.map(f=>({...f}));const first=LOCATIONS[k].facilities[0];LOCATIONS[k].name=first?.name||'';LOCATIONS[k].address=first?.address||'';if(!LOCATIONS[k].facilities.some(f=>f.id===S.facilityId))S.facilityId=first?.id||''});
  if(LOCATIONS.hcm)LOCATIONS.hcm.meta=`${VENUE.hours} · ${VENUE.hotline}`}
function applyVenue(){const swaps=['hotline','hours'].flatMap(k=>[...VENUE_SEEN[k]].filter(a=>a!==VENUE[k]).map(a=>[a,VENUE[k]]));
  if(swaps.length){const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.parentElement&&!n.parentElement.closest('script,style,[data-site-editing],#site-edit-bar,#site-edit-pop,#modal,.venue-form')?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT});
    let n;while((n=w.nextNode())){let t=n.nodeValue,c=t;swaps.forEach(([a,b])=>{c=c.split(a).join(b)});if(c!==t)n.nodeValue=c}}
  [...VENUE_SEEN.hotline].filter(h=>h!==VENUE.hotline).forEach(h=>document.querySelectorAll(`a[href="tel:${digits(h)}"]`).forEach(a=>a.href='tel:'+digits(VENUE.hotline)));
  document.querySelectorAll('a[href^="https://zalo.me/"]').forEach(a=>{a.href='https://zalo.me/'+digits(VENUE.zalo);if(/^[\d\s.]+$/.test(a.textContent.trim()))a.textContent=VENUE.zalo});
  document.querySelectorAll('a[href="https://m.me/"],a[data-venue="messenger"]').forEach(a=>{a.href=VENUE.messenger;a.dataset.venue='messenger'})}
applyVenueData();

function renderVenueCard(){let card=$('cms-venue-card');if(!card){card=document.createElement('section');card.className='panel';card.id='cms-venue-card';const host=$('cms-edit-card');host?host.after(card):$('v-cms').querySelector('.board > div').prepend(card)}
  const f=(id,label,val,type='text',help='')=>`<div class="ufield"><label for="${id}">${label}</label><div class="in"><input id="${id}" type="${type}" value="${escapeText(val)}" autocomplete="off"></div>${help?`<span class="help">${help}</span>`:''}</div>`;
  const locs=Object.entries(VENUE_FORM.locs).map(([k,facilities])=>`<fieldset class="av-fs venue-city"><legend>${escapeText(LOCATIONS[k].city)}</legend><div class="venue-facilities">${facilities.map((branch,i)=>`<section class="venue-facility" data-city="${k}" data-id="${escapeText(branch.id)}"><header><b>${escapeText(branch.name||`Cơ sở ${i+1}`)}</b><button type="button" class="venue-remove" onclick="removeVenueFacility('${k}','${escapeText(branch.id)}')" ${facilities.length<=1?'disabled':''}>Xoá cơ sở</button></header>${f(`vn-${k}-${branch.id}-name`,'Tên cơ sở',branch.name)}${f(`vn-${k}-${branch.id}-address`,'Địa chỉ',branch.address,'text','Có thể bổ sung địa chỉ chính xác sau.')}
  <div class="venue-services"><label><input type="checkbox" data-service="npc" ${branch.npc?'checked':''}> Có thể đặt thêm NPC</label><label><input type="checkbox" data-service="costume" ${branch.costume?'checked':''}> Có trang phục cổ trang</label></div></section>`).join('')}</div><button type="button" class="ubtn venue-add" onclick="addVenueFacility('${k}')">+ Thêm cơ sở tại ${escapeText(LOCATIONS[k].city)}</button></fieldset>`).join('');
  card.innerHTML=`<div class="hd"><div><h2>Thông tin quán</h2><div class="d">Quản lý hotline, giờ mở cửa, từng cơ sở và dịch vụ có tại mỗi địa điểm.</div></div></div><form class="bd venue-form" onsubmit="saveVenue(event)" novalidate><div class="venue-grid">${f('vn-hotline','Hotline giữ chỗ',VENUE_FORM.hotline,'tel')}${f('vn-hours','Giờ mở cửa',VENUE_FORM.hours)}${f('vn-messenger','Link Messenger của Page',VENUE_FORM.messenger,'url','Ví dụ: https://m.me/kichbansat')}${f('vn-zalo','Số Zalo OA hoặc Zalo của quán',VENUE_FORM.zalo,'tel')}</div><h3 class="venue-h">Cơ sở và dịch vụ</h3><p class="venue-help">Mỗi thành phố có thể có nhiều cơ sở. Chỉ bật dịch vụ khi cơ sở đã xác nhận khả năng phục vụ.</p><div class="venue-locs">${locs}</div><p class="sep-err" id="vn-err" hidden></p><div class="row" style="justify-content:flex-end;gap:8px">${JSON.stringify(VENUE)!==JSON.stringify(VENUE_ORIG)?'<button type="button" class="ubtn" onclick="resetVenue()">Về thông tin gốc</button>':''}<button type="submit" class="ubtn primary">Xem trước và đăng</button></div></form>`}
function readVenueForm(){const locs=Object.fromEntries(Object.keys(VENUE_FORM.locs).map(k=>[k,[...document.querySelectorAll(`.venue-facility[data-city="${k}"]`)].map(row=>{const id=row.dataset.id;return{id,name:$(`vn-${k}-${id}-name`).value.trim(),address:$(`vn-${k}-${id}-address`).value.trim(),npc:!!row.querySelector('[data-service=npc]').checked,costume:!!row.querySelector('[data-service=costume]').checked}})]));return{hotline:$('vn-hotline').value.trim(),hours:$('vn-hours').value.trim(),messenger:$('vn-messenger').value.trim(),zalo:$('vn-zalo').value.trim(),locs}}
function addVenueFacility(k){VENUE_FORM=readVenueForm();VENUE_FORM.locs[k].push({id:`${k}-branch-${Date.now().toString(36)}`,name:'',address:'',npc:false,costume:false});renderVenueCard();document.querySelector(`.venue-facility[data-city="${k}"]:last-child input`)?.focus()}
function removeVenueFacility(k,id){VENUE_FORM=readVenueForm();if(VENUE_FORM.locs[k].length<=1)return;VENUE_FORM.locs[k]=VENUE_FORM.locs[k].filter(f=>f.id!==id);renderVenueCard()}
function saveVenue(e){e.preventDefault();const n=readVenueForm(),err=$('vn-err');
  const msg=!/^0\d{9}$/.test(digits(n.hotline))?'Hotline phải là số điện thoại 10 số.':!/^0\d{9}$/.test(digits(n.zalo))?'Số Zalo phải là số điện thoại 10 số.':!/^https:\/\/(m\.me|www\.facebook\.com|facebook\.com)\//.test(n.messenger)?'Link Messenger phải bắt đầu bằng https://m.me/ hoặc link Facebook.':!n.hours?'Nhập giờ mở cửa.':Object.entries(n.locs).some(([k,items])=>!items.length||items.some(f=>!f.name))?'Mỗi cơ sở cần có tên.':'';
  if(msg){err.textContent=msg;err.hidden=false;return}err.hidden=true;
  const rows=[['Hotline',VENUE.hotline,n.hotline],['Giờ mở cửa',VENUE.hours,n.hours],['Messenger',VENUE.messenger,n.messenger],['Zalo',VENUE.zalo,n.zalo],...Object.keys(n.locs).map(k=>[`${LOCATIONS[k].city} · cơ sở`,VENUE.locs[k].map(f=>`${f.name} — ${f.address||'chưa có địa chỉ'}${f.npc?' · NPC':''}${f.costume?' · trang phục':''}`).join(' / '),n.locs[k].map(f=>`${f.name} — ${f.address||'chưa có địa chỉ'}${f.npc?' · NPC':''}${f.costume?' · trang phục':''}`).join(' / ')])].filter(r=>r[1]!==r[2]);
  if(!rows.length){toast('Không có thay đổi');return}
  window.__venueNext=n;
  modal(`Đăng ${rows.length} thay đổi thông tin quán?`,`<p style="color:#C9CDD6;font-size:13.5px">Khách thấy ngay ở mọi chỗ nhắc tới các thông tin này.</p><ul class="pub-list">${rows.map(r=>`<li><span>${escapeText(r[0])}</span>${escapeText(r[1])} → ${escapeText(r[2])}</li>`).join('')}</ul>`,`<button class="ubtn" onclick="closeModal()">Chưa đăng</button><button class="ubtn primary" data-autofocus onclick="publishVenue()">Đăng</button>`)}
function publishVenue(){VENUE_SEEN.hotline.add(VENUE.hotline);VENUE_SEEN.hours.add(VENUE.hours);VENUE=window.__venueNext;VENUE_FORM=JSON.parse(JSON.stringify(VENUE));try{localStorage.setItem(VENUE_STORE,JSON.stringify(VENUE))}catch(e){}closeModal();applyVenueData();render();applyVenue();renderVenueCard();toast('Đã đăng thông tin quán')}
function resetVenue(){window.__venueNext=JSON.parse(JSON.stringify(VENUE_ORIG));modal('Về thông tin gốc?','<p style="color:#C9CDD6;font-size:13.5px">Hotline, giờ mở cửa, link, cơ sở và dịch vụ trở lại như ban đầu.</p>','<button class="ubtn" onclick="closeModal()">Huỷ</button><button class="ubtn primary" data-autofocus onclick="publishVenue();try{localStorage.removeItem(VENUE_STORE)}catch(e){}">Về gốc</button>')}

/* ---------- Script facts beyond numbers: genres, difficulty, age, horror, badge ---------- */
const SCN_META=[['diff','Độ khó (1–5)',1,5],['horror','Mức kinh dị (0–5)',0,5],['age','Độ tuổi tối thiểu',0,99]];

const renderBeforeVenue=render;
render=function(animate){renderBeforeVenue(animate);applyVenue();if(S.side==='admin'&&S.view==='cms'){renderVenueCard()}};
const goBeforeVenue=go;
go=function(v){goBeforeVenue(v);applyVenue()};
applyVenue();
