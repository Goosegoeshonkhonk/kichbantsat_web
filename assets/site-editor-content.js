/* Canvas editor, part 2: add and hide scripts and news on the page; page title, share text and image descriptions.
   Everything here goes through the same draft → "Đăng thay đổi" flow as other canvas edits (SITE_EDITS in site-editor.js). */

/* ---------- Content model: the published site = original data + additions − removals ---------- */
const NEWS_ORIG=NEWS.map(n=>({...n}));
const SCN_HIDDEN_ORIG=Object.fromEntries(Object.entries(SCN).map(([k,c])=>[k,!!c.hidden]));
const addedNow=new Set();
function applyContent(){const A=SITE_EDITS.addScn,R=SITE_EDITS.rmScn;
  addedNow.forEach(id=>{if(!A[id]){delete SCN[id];delete COVERS[id];addedNow.delete(id)}});
  Object.entries(A).forEach(([id,o])=>{const keep=SCN[id]&&addedNow.has(id)?SCN[id]:null;SCN[id]=Object.assign(keep||{},JSON.parse(JSON.stringify(o)));COVERS[id]=o.cover;addedNow.add(id)});
  Object.keys(SCN).forEach(k=>{SCN[k].hidden=(SCN_HIDDEN_ORIG[k]||false)||!!R[k]});
  const added=Object.values(SITE_EDITS.addNews).sort((a,b)=>(b.created||0)-(a.created||0));
  NEWS.splice(0,NEWS.length,...added.filter(n=>!SITE_EDITS.rmNews[n.id]),...NEWS_ORIG.filter(n=>!SITE_EDITS.rmNews[n.id]))
  /* The script on screen may have just been removed from the draft: fall back to the library. */
  if(!SCN[S.scenario]){S.scenario=Object.keys(SCN).find(k=>!SCN[k].hidden)||Object.keys(SCN)[0];if(['detail','book'].includes(S.view))contentNeedsList=true}}
let contentNeedsList=false;
/* A hidden script takes no new bookings. */
const fitBeforeHidden=fit;
fit=function(s,n){const c=SCN[s.sc];if(!c||c.hidden)return{ok:false,txt:'Kịch bản đã ẩn',cls:'gray',void:true};return fitBeforeHidden(s,n)};

/* ---------- Edit-mode controls on the cards ---------- */
const slugOf=t=>t.normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40)||'kich-ban';
function decorateEditable(){document.querySelectorAll('.ed-add,.ed-hide').forEach(x=>x.remove());if(!siteEditing||editPreview)return;
  const grid=$('archive-cards');if(grid&&S.view==='list'){grid.querySelectorAll('.archive-card').forEach(card=>{const id=scriptOf(card.querySelector('.archive-copy')||card);if(!id)return;
      const b=document.createElement('button');b.type='button';b.className='ed-hide';b.dataset.noedit='1';b.textContent=SITE_EDITS.addScn[id]?'Bỏ kịch bản mới':'Ẩn kịch bản';b.onclick=e=>{e.stopPropagation();e.preventDefault();hideScript(id)};card.append(b)});
    const add=document.createElement('button');add.type='button';add.className='ed-add';add.dataset.noedit='1';add.innerHTML='<b>+ Thêm kịch bản</b><span>Tên, ảnh bìa, giới thiệu, thông số</span>';add.onclick=e=>{e.stopPropagation();openAddScript()};grid.append(add);
    const hiddenIds=Object.keys(SITE_EDITS.rmScn).filter(k=>SCN[k]);if(hiddenIds.length){const note=document.createElement('div');note.className='ed-add ed-hidden-list';note.dataset.noedit='1';note.innerHTML=`<b>Đang ẩn (${hiddenIds.length})</b>${hiddenIds.map(k=>`<button type="button" onclick="event.stopPropagation();unhideScript('${k}')">${escapeText(SCN[k].name)} · hiện lại</button>`).join('')}`;grid.append(note)}}
  const news=document.querySelector('#news-list .dispatch-grid');if(news&&S.view==='news'){news.querySelectorAll('.dispatch-card').forEach(card=>{const m=(card.getAttribute('onclick')||'').match(/openPost\('([^']+)'\)/);if(!m)return;const id=m[1];
      const b=document.createElement('button');b.type='button';b.className='ed-hide';b.dataset.noedit='1';b.textContent=SITE_EDITS.addNews[id]?'Bỏ bài mới':'Gỡ bài';b.onclick=e=>{e.stopPropagation();e.preventDefault();hideNews(id)};card.append(b)});
    const add=document.createElement('button');add.type='button';add.className='ed-add';add.dataset.noedit='1';add.innerHTML='<b>+ Thêm bài tin</b><span>Tiêu đề, ngày, ảnh, nội dung</span>';add.onclick=e=>{e.stopPropagation();openAddNews()};news.append(add);
    const gone=Object.keys(SITE_EDITS.rmNews).map(id=>NEWS_ORIG.find(n=>n.id===id)).filter(Boolean);if(gone.length){const note=document.createElement('div');note.className='ed-add ed-hidden-list';note.dataset.noedit='1';note.innerHTML=`<b>Đã gỡ (${gone.length})</b>${gone.map(n=>`<button type="button" onclick="event.stopPropagation();unhideNews('${n.id}')">${escapeText(n.title)} · đưa lại</button>`).join('')}`;news.append(note)}}}
function edPush(bag,key){editHistory.push({type:bag,key,prev:SITE_EDITS[bag][key]===undefined?undefined:JSON.parse(JSON.stringify(SITE_EDITS[bag][key]))})}
function edCommit(msg){saveEdits();render();updateEditBar();rebuildPagePicker();toast(msg)}

/* ---------- Add a script ---------- */
let newCover='';
function coverPicker(prefix,current){return `<div class="ed-cover"><img id="${prefix}-prev" src="${current||''}" alt="" ${current?'':'hidden'}><div class="ed-cover-actions"><label class="ubtn sep-up">Tải ảnh lên<input type="file" accept="image/*" onchange="edUpload(this,'${prefix}')"></label><select id="${prefix}-lib" onchange="edPick('${prefix}',this.value)" aria-label="Chọn ảnh từ thư viện"><option value="">Hoặc chọn từ thư viện…</option>${LIBRARY.map(a=>`<option value="${a.src}">${escapeText(a.label)}</option>`).join('')}</select></div></div>`}
function edUpload(input,prefix){const f=input.files&&input.files[0];if(!f)return;const rd=new FileReader();rd.onload=()=>edPick(prefix,rd.result);rd.readAsDataURL(f)}
function edPick(prefix,src){if(!src)return;newCover=src;const im=$(prefix+'-prev');im.src=src;im.hidden=false}
function openAddScript(){newCover='';const gs=allGenres();
  modal('Thêm kịch bản',`<form id="ed-scn" class="ed-form" onsubmit="saveNewScript(event)" novalidate>
    <div class="ufield"><label for="ed-n">Tên kịch bản <b aria-hidden="true">*</b></label><div class="in"><input id="ed-n" maxlength="60" aria-describedby="ed-n-e"></div><span class="error" id="ed-n-e" hidden></span></div>
    <div class="ufield"><label>Ảnh bìa <b aria-hidden="true">*</b> <small>dọc, khoảng 4:5</small></label>${coverPicker('ed-c','')}<span class="error" id="ed-c-e" hidden></span></div>
    <div class="ufield"><label for="ed-l">Giới thiệu ngắn <b aria-hidden="true">*</b></label><div class="in" style="min-height:90px;align-items:flex-start;padding:8px 10px"><textarea id="ed-l" rows="3" maxlength="280" aria-describedby="ed-l-e"></textarea></div><span class="error" id="ed-l-e" hidden></span></div>
    <div class="ed-grid">${[['ed-min','Người tối thiểu',5],['ed-max','Người tối đa',6],['ed-d1','Thời lượng từ (giờ)',3],['ed-d2','Thời lượng đến (giờ)',4],['ed-p','Giá ngày (đ)',199000],['ed-pn','Giá từ 20h (đ)',239000],['ed-age','Độ tuổi',16],['ed-diff','Độ khó 1–5',3]].map(([id,l,v])=>`<div class="ufield"><label for="${id}">${l}</label><div class="in"><input id="${id}" type="number" value="${v}" inputmode="decimal"></div></div>`).join('')}</div>
    <fieldset class="av-fs"><legend>Thể loại (1 đến 4)</legend><div class="ed-tags">${gs.map(g=>`<label class="sep-tag"><input type="checkbox" name="tag" value="${escapeText(g)}"><span>${escapeText(g)}</span></label>`).join('')}</div><span class="error" id="ed-t-e" hidden></span></fieldset>
    <p class="sep-note">Kịch bản mới là bản nháp: khách chỉ thấy sau khi bấm "Đăng thay đổi". Lịch chơi thêm ở Hàng đợi.</p></form>`,
    `<button class="ubtn" onclick="closeModal()">Huỷ</button><button class="ubtn primary" onclick="document.getElementById('ed-scn').requestSubmit()">Thêm vào bản nháp</button>`)}
function saveNewScript(e){e.preventDefault();const v=id=>$(id).value.trim(),num=id=>Number($(id).value);const tags=[...document.querySelectorAll('#ed-scn input[name=tag]:checked')].map(x=>x.value);
  const errs={'ed-n':!v('ed-n')?'Nhập tên kịch bản.':Object.values(SCN).some(c=>c.name.toLowerCase()===v('ed-n').toLowerCase())?'Đã có kịch bản trùng tên.':'','ed-c':!newCover?'Chọn hoặc tải ảnh bìa.':'','ed-l':!v('ed-l')?'Viết một câu giới thiệu.':'','ed-t':!tags.length?'Chọn ít nhất 1 thể loại.':tags.length>4?'Tối đa 4 thể loại.':''};
  const nums=num('ed-min')>0&&num('ed-max')>=num('ed-min')&&num('ed-d1')>0&&num('ed-d2')>=num('ed-d1')&&num('ed-p')>0&&num('ed-pn')>0;if(!nums)errs['ed-t']=errs['ed-t']||'Kiểm tra số người, thời lượng và giá (tối đa ≥ tối thiểu, mọi số > 0).';
  let first=null;Object.entries(errs).forEach(([k,m])=>{const box=$(k+'-e');if(box){box.textContent=m;box.hidden=!m}const inp=$(k);if(inp)inp.setAttribute('aria-invalid',String(!!m));if(m&&!first)first=inp||box});if(first){first.focus?.();return}
  let id=slugOf(v('ed-n'));while(SCN[id])id+='-2';
  const o={id,group:'pa',rate:250000,fields:{},name:v('ed-n'),lede:v('ed-l'),tags,min:num('ed-min'),max:num('ed-max'),durMin:num('ed-d1'),durMax:num('ed-d2'),priceDay:num('ed-p'),priceNight:num('ed-pn'),age:num('ed-age')||16,diff:Math.min(5,Math.max(1,num('ed-diff')||3)),horror:0,cover:newCover,created:Date.now()};
  edPush('addScn',id);SITE_EDITS.addScn[id]=o;closeModal();edCommit(`Đã thêm "${o.name}" vào bản nháp`)}
function hideScript(id){const c=SCN[id];if(SITE_EDITS.addScn[id]){edPush('addScn',id);delete SITE_EDITS.addScn[id];edCommit(`Đã bỏ "${c.name}" khỏi bản nháp`);return}
  const busy=S.slots.filter(s=>s.sc===id&&!s.ended&&people(s)>0).length;
  modal(`Ẩn "${c.name}"?`,`<p style="color:#C9CDD6;font-size:13.5px">Kịch bản biến khỏi trang chủ, Khám phá và Đặt lịch sau khi đăng; dữ liệu vẫn còn, hiện lại được bất cứ lúc nào.${busy?` <b style="color:#F2C97A">${busy} khung giờ đang có khách giữ chỗ</b>: các chỗ đó vẫn giữ nguyên, chỉ không nhận thêm khách.`:''}</p>`,`<button class="ubtn" onclick="closeModal()">Huỷ</button><button class="ubtn danger" data-autofocus onclick="closeModal();edPush('rmScn','${id}');SITE_EDITS.rmScn['${id}']=true;edCommit('Đã ẩn trong bản nháp')">Ẩn kịch bản</button>`)}
function unhideScript(id){edPush('rmScn',id);delete SITE_EDITS.rmScn[id];edCommit('Sẽ hiện lại sau khi đăng')}

/* ---------- Add or remove news ---------- */
function openAddNews(){newCover='';
  modal('Thêm bài tin',`<form id="ed-news" class="ed-form" onsubmit="saveNewNews(event)" novalidate>
    <div class="ufield"><label for="en-t">Tiêu đề <b aria-hidden="true">*</b></label><div class="in"><input id="en-t" maxlength="90"></div><span class="error" id="en-t-e" hidden></span></div>
    <div class="ufield"><label for="en-d">Ngày đăng</label><div class="in"><input id="en-d" value="17/10/2026" placeholder="dd/mm/yyyy"></div></div>
    <div class="ufield"><label>Ảnh bìa <small>ngang, khoảng 16:10</small></label>${coverPicker('en-c','')}</div>
    <div class="ufield"><label for="en-b">Nội dung <b aria-hidden="true">*</b></label><div class="in" style="min-height:110px;align-items:flex-start;padding:8px 10px"><textarea id="en-b" rows="4"></textarea></div><span class="error" id="en-b-e" hidden></span></div>
    <p class="sep-note">Bài mới là bản nháp: khách chỉ thấy sau khi bấm "Đăng thay đổi".</p></form>`,
    `<button class="ubtn" onclick="closeModal()">Huỷ</button><button class="ubtn primary" onclick="document.getElementById('ed-news').requestSubmit()">Thêm vào bản nháp</button>`)}
function saveNewNews(e){e.preventDefault();const v=id=>$(id).value.trim();const errs={'en-t':v('en-t')?'':'Nhập tiêu đề.','en-b':v('en-b')?'':'Nhập nội dung.'};
  let first=null;Object.entries(errs).forEach(([k,m])=>{$(k+'-e').textContent=m;$(k+'-e').hidden=!m;$(k).setAttribute('aria-invalid',String(!!m));if(m&&!first)first=$(k)});if(first){first.focus();return}
  const id='n'+Date.now().toString(36);const o={id,date:v('en-d')||'17/10/2026',title:v('en-t'),body:v('en-b'),created:Date.now()};if(newCover)o.image=newCover;
  edPush('addNews',id);SITE_EDITS.addNews[id]=o;closeModal();edCommit(`Đã thêm bài "${o.title}" vào bản nháp`)}
function hideNews(id){if(SITE_EDITS.addNews[id]){edPush('addNews',id);delete SITE_EDITS.addNews[id];edCommit('Đã bỏ bài mới khỏi bản nháp');return}
  const n=NEWS.find(x=>x.id===id);modal(`Gỡ bài "${n.title}"?`,'<p style="color:#C9CDD6;font-size:13.5px">Bài biến khỏi Tin tức và trang chủ sau khi đăng; đưa lại được bất cứ lúc nào.</p>',`<button class="ubtn" onclick="closeModal()">Huỷ</button><button class="ubtn danger" data-autofocus onclick="closeModal();edPush('rmNews','${id}');SITE_EDITS.rmNews['${id}']=true;edCommit('Đã gỡ trong bản nháp')">Gỡ bài</button>`)}
function unhideNews(id){edPush('rmNews',id);delete SITE_EDITS.rmNews[id];edCommit('Sẽ đưa lại sau khi đăng')}

/* Script facts on an added script edit the added record itself. */
const saveScnFormBeforeAdded=saveScnForm;
saveScnForm=function(e){const id=popTarget&&popTarget.id;if(!id||!SITE_EDITS.addScn[id])return saveScnFormBeforeAdded(e);
  e.preventDefault();const f=e.target,o=JSON.parse(JSON.stringify(SITE_EDITS.addScn[id]));SCN_FIELDS.forEach(([k])=>o[k]=Number(f.elements[k].value));SCN_META.forEach(([k])=>o[k]=Number(f.elements[k].value));o.badge=f.elements.badge.value.trim()||undefined;
  const nt=f.elements.newtag.value.trim();o.tags=[...f.querySelectorAll('input[name="tag"]:checked')].map(x=>x.value);if(nt&&!o.tags.includes(nt))o.tags.push(nt);
  if(!o.tags.length||o.min>o.max||o.durMin>o.durMax||SCN_FIELDS.some(([k])=>!(o[k]>0))){$('sep-err').textContent='Kiểm tra thể loại, số người, thời lượng và giá.';$('sep-err').hidden=false;return}
  edPush('addScn',id);SITE_EDITS.addScn[id]=o;closeImagePicker();edCommit('Đã sửa kịch bản mới')};

/* ---------- Page title, share text and share image ---------- */
const SITE_NAME='Kịch bản sát';
function pageKey(){if(S.side!=='cust')return null;if(S.view==='detail'||S.view==='book')return 'detail:'+S.scenario;if(S.view==='post'&&typeof lastPost!=='undefined'&&lastPost)return 'post:'+lastPost;return S.view}
function pageDefaults(k){if(!k)return{title:'Quản lý · '+SITE_NAME,desc:'',image:''};
  if(k.startsWith('detail:')){const c=SCN[k.slice(7)];return c?{title:`${c.name} · ${SITE_NAME}`,desc:c.lede,image:COVERS[c.id]||''}:{title:SITE_NAME,desc:'',image:''}}
  if(k.startsWith('post:')){const n=NEWS.find(x=>x.id===k.slice(5));return n?{title:`${n.title} · ${SITE_NAME}`,desc:n.body.slice(0,160),image:newsImage(n)}:{title:SITE_NAME,desc:'',image:''}}
  const home='Kịch bản sát · Mỗi người một bí mật';return{title:k==='home'?home:`${LBL[k]||k} · ${SITE_NAME}`,desc:k==='home'?'Bước vào một câu chuyện, sống một vai diễn. Xem lịch còn chỗ và giữ chỗ qua Messenger hoặc Zalo.':'',image:'assets/illustrations/story-theatre.webp'}}
function metaTag(attr,name){let m=document.head.querySelector(`meta[${attr}="${name}"]`);if(!m){m=document.createElement('meta');m.setAttribute(attr,name);document.head.append(m)}return m}
function applyMeta(){const k=pageKey(),d=pageDefaults(k),e=(k&&SITE_EDITS.meta[k])||{};const title=e.title||d.title,desc=e.desc||d.desc,image=e.image||d.image;
  document.title=title;metaTag('name','description').content=desc;metaTag('property','og:title').content=title;metaTag('property','og:description').content=desc;metaTag('property','og:image').content=image&&!image.startsWith('data:')?new URL(image,location.href).href:'';metaTag('property','og:type').content='website'}

/* ---------- Image descriptions (alt) ---------- */
const altKey=el=>el.tagName==='IMG'?el.getAttribute('src'):bgUrl(el);
function applyAlt(){const A=SITE_EDITS.alt;if(!Object.keys(A).length)return;EDIT_ROOTS().forEach(root=>{if(!root)return;
  root.querySelectorAll('img').forEach(i=>{const t=A[i.getAttribute('src')];if(t!==undefined)i.alt=t});
  root.querySelectorAll('[role="img"][style*="background-image"]').forEach(el=>{const t=A[bgUrl(el)];if(t!==undefined)el.setAttribute('aria-label',t)})})}
function pageImages(){const view=visibleView($('side-cust'));if(!view)return[];const seen=new Set();
  return [...view.querySelectorAll('img,[role="img"][style*="background-image"]')].filter(el=>el.offsetParent&&!el.closest('[aria-hidden="true"]')&&!(el.tagName==='IMG'&&el.getAttribute('alt')===''&&!el.closest('.archive-art,.dispatch-image,.bk-cover,.open-slot')))
    .map(el=>({el,key:altKey(el),alt:el.tagName==='IMG'?el.getAttribute('alt')||'':el.getAttribute('aria-label')||''})).filter(x=>x.key&&!seen.has(x.key)&&seen.add(x.key))}
function openMetaForm(){const k=pageKey();if(!k){toast('Mở một trang khách để sửa');return}const d=pageDefaults(k),e=SITE_EDITS.meta[k]||{};const imgs=pageImages();
  const counter=(id,max)=>`oninput="document.getElementById('${id}-n').textContent=this.value.length+'/${max}';edMetaPreview()"`;
  modal('Tiêu đề, chia sẻ và mô tả ảnh',`<form id="ed-meta" class="ed-form" onsubmit="saveMeta(event)" novalidate>
    <p class="sep-note" style="margin-top:0">Trang: <b>${escapeText(d.title)}</b>. Để trống là dùng nội dung mặc định.</p>
    <div class="ufield"><label for="em-t">Tiêu đề tab và tiêu đề khi chia sẻ <small id="em-t-n">${(e.title||'').length}/60</small></label><div class="in"><input id="em-t" maxlength="70" value="${escapeText(e.title||'')}" placeholder="${escapeText(d.title)}" ${counter('em-t',60)}></div></div>
    <div class="ufield"><label for="em-d">Mô tả khi chia sẻ link <small id="em-d-n">${(e.desc||'').length}/160</small></label><div class="in" style="min-height:80px;align-items:flex-start;padding:8px 10px"><textarea id="em-d" rows="3" maxlength="200" placeholder="${escapeText(d.desc||'Một câu giới thiệu trang này')}" ${counter('em-d',160)}>${escapeText(e.desc||'')}</textarea></div></div>
    <div class="ufield"><label for="em-i">Ảnh khi chia sẻ</label><div class="in"><select id="em-i" onchange="edMetaPreview()"><option value="">Mặc định của trang</option>${[...new Set([...imgs.map(x=>x.key),...LIBRARY.map(a=>a.src)])].filter(src=>!String(src).startsWith('data:')||src===e.image).map(src=>`<option value="${escapeText(src)}" ${src===e.image?'selected':''}>${escapeText((LIBRARY.find(a=>a.src===src)||{}).label||String(src).split('/').pop().slice(0,40))}</option>`).join('')}</select></div></div>
    <div class="share-card" aria-hidden="true"><img id="em-prev-i" alt=""><div><small>ksat.vn</small><b id="em-prev-t"></b><span id="em-prev-d"></span></div></div>
    <fieldset class="av-fs"><legend>Mô tả ảnh trên trang này (${imgs.length})</legend>${imgs.length?imgs.map((x,i)=>`<div class="alt-row"><img src="${escapeText(x.key)}" alt=""><label for="alt-${i}">${x.alt?'':'<b class="alt-miss">Thiếu mô tả</b>'}<input id="alt-${i}" data-key="${escapeText(x.key)}" value="${escapeText(SITE_EDITS.alt[x.key]??x.alt)}" maxlength="140" placeholder="Ảnh này cho thấy gì?"></label></div>`).join(''):'<p class="sep-note">Trang này không có ảnh cần mô tả.</p>'}</fieldset>
    <p class="sep-note">Mô tả ảnh giúp người dùng trình đọc màn hình và Google hiểu ảnh. Ảnh trang trí không cần mô tả.</p></form>`,
    `<button class="ubtn" onclick="closeModal()">Huỷ</button><button class="ubtn primary" onclick="document.getElementById('ed-meta').requestSubmit()">Lưu vào bản nháp</button>`);
  edMetaPreview()}
function edMetaPreview(){const k=pageKey(),d=pageDefaults(k);const t=$('em-t').value.trim()||d.title,ds=$('em-d').value.trim()||d.desc,im=$('em-i').value||d.image;$('em-prev-t').textContent=t;$('em-prev-d').textContent=ds||'(chưa có mô tả)';const i=$('em-prev-i');i.src=im||'';i.hidden=!im}
function saveMeta(ev){ev.preventDefault();const k=pageKey();const next={title:$('em-t').value.trim(),desc:$('em-d').value.trim(),image:$('em-i').value};Object.keys(next).forEach(x=>{if(!next[x])delete next[x]});
  const same=JSON.stringify(next)===JSON.stringify(SITE_EDITS.meta[k]||{});if(!same){edPush('meta',k);if(Object.keys(next).length)SITE_EDITS.meta[k]=next;else delete SITE_EDITS.meta[k]}
  let altN=0;document.querySelectorAll('#ed-meta input[data-key]').forEach(inp=>{const key=inp.dataset.key,val=inp.value.trim();const cur=SITE_EDITS.alt[key];const base=pageImages().find(x=>x.key===key);const orig=base?base.alt:'';
    if(val===(cur??orig))return;edPush('alt',key);if(val===orig&&cur!==undefined)delete SITE_EDITS.alt[key];else SITE_EDITS.alt[key]=val;altN++});
  closeModal();if(same&&!altN){toast('Không có thay đổi');return}edCommit(`Đã lưu ${same?'':'tiêu đề, chia sẻ'}${!same&&altN?' và ':''}${altN?altN+' mô tả ảnh':''} vào bản nháp`)}
/* The image picker can describe the image too. */
const openImagePickerBeforeAlt=openImagePicker;
openImagePicker=function(t){openImagePickerBeforeAlt(t);const key=altKey(t.el);const cur=SITE_EDITS.alt[key]??(t.el.tagName==='IMG'?t.el.getAttribute('alt')||'':t.el.getAttribute('aria-label')||'');
  const box=document.createElement('div');box.className='sep-alt';box.innerHTML=`<label for="sep-alt-in">Mô tả ảnh (alt)</label><div class="cmd-row"><input id="sep-alt-in" value="${escapeText(cur)}" maxlength="140" placeholder="Ảnh này cho thấy gì?"><button type="button" class="ubtn" onclick="saveAltFromPicker()">Lưu mô tả</button></div>`;pop.querySelector('.sep-cur').after(box)};
function saveAltFromPicker(){const t=popTarget;if(!t)return;const key=altKey(t.el),val=$('sep-alt-in').value.trim();edPush('alt',key);SITE_EDITS.alt[key]=val;closeImagePicker();edCommit('Đã lưu mô tả ảnh vào bản nháp')}

/* ---------- Toolbar, page picker, publish list ---------- */
(function(){const b=document.createElement('button');b.type='button';b.className='ubtn';b.id='seb-meta';b.textContent='Tiêu đề & chia sẻ';b.onclick=openMetaForm;$('seb-publish').before(b)})();
function rebuildPagePicker(){const sel=$('seb-page');if(!sel)return;const cur=sel.value;const list=[['home','Trang chủ'],['city','Màn chọn thành phố'],['list','Khám phá'],...Object.values(SCN).filter(c=>!c.hidden||SITE_EDITS.rmScn[c.id]).map(c=>['detail:'+c.id,'Kịch bản · '+c.name+(SITE_EDITS.addScn[c.id]?' (mới)':SITE_EDITS.rmScn[c.id]?' (đang ẩn)':'')]),['booking','Đặt lịch'],['book1','Form đặt lịch · chọn giờ'],['book2','Form đặt lịch · giữ chỗ'],['news','Tin tức'],...NEWS.map(n=>['post:'+n.id,'Bài tin · '+n.title]),['about','Về chúng tôi'],['policy','Cọc và huỷ'],['gms','Người dẫn'],['faq','Hỏi đáp'],['lookup','Tra cứu']];
  sel.innerHTML=list.map(([v,l])=>`<option value="${v}">${escapeText(l)}</option>`).join('');if([...sel.options].some(o=>o.value===cur))sel.value=cur}
const changeListBeforeContent=changeList;
changeList=function(){const base=changeListBeforeContent();const P=JSON.parse(PUBLISHED||'{}'),D=JSON.parse(serialEdits()),rows=[];const keys=k=>new Set([...Object.keys(P[k]||{}),...Object.keys(D[k]||{})]);const diff=(k,x)=>JSON.stringify((P[k]||{})[x])!==JSON.stringify((D[k]||{})[x]);
  keys('addScn').forEach(x=>{if(diff('addScn',x))rows.push(`<li><span>Kịch bản mới</span>${escapeText((D.addScn[x]||P.addScn[x]).name)}${D.addScn[x]?'':' (bỏ)'}</li>`)});
  keys('rmScn').forEach(x=>{if(diff('rmScn',x))rows.push(`<li><span>${D.rmScn&&D.rmScn[x]?'Ẩn kịch bản':'Hiện lại kịch bản'}</span>${escapeText(SCN[x]?SCN[x].name:x)}</li>`)});
  keys('addNews').forEach(x=>{if(diff('addNews',x))rows.push(`<li><span>Bài tin mới</span>${escapeText((D.addNews[x]||P.addNews[x]).title)}${D.addNews[x]?'':' (bỏ)'}</li>`)});
  keys('rmNews').forEach(x=>{if(diff('rmNews',x)){const n=NEWS_ORIG.find(y=>y.id===x);rows.push(`<li><span>${D.rmNews&&D.rmNews[x]?'Gỡ bài tin':'Đưa lại bài tin'}</span>${escapeText(n?n.title:x)}</li>`)}});
  keys('meta').forEach(x=>{if(diff('meta',x))rows.push(`<li><span>Tiêu đề và chia sẻ</span>${escapeText(pageDefaults(x).title)}</li>`)});
  const altN=[...keys('alt')].filter(x=>diff('alt',x)).length;if(altN)rows.push(`<li><span>Mô tả ảnh</span>${altN} ảnh</li>`);
  if(!rows.length)return base;return base?base.replace('</ul>',rows.join('')+'</ul>'):`<ul class="pub-list">${rows.join('')}</ul>`};

/* ---------- Wire into rendering ---------- */
const renderBeforeContent=render;
render=function(animate){applyContent();renderBeforeContent(animate);applyAlt();applyMeta();decorateEditable();if(contentNeedsList){contentNeedsList=false;go('list')}};
const goBeforeMeta=go;
go=function(v){goBeforeMeta(v);applyAlt();applyMeta();decorateEditable()};
const loadEditStateBeforeContent=loadEditState;
loadEditState=function(o){loadEditStateBeforeContent(o);applyContent();render();rebuildPagePicker()};
const enterBeforePicker=enterSiteEditing;
enterSiteEditing=function(){enterBeforePicker();rebuildPagePicker();decorateEditable()};
const toggleEditPreviewBeforeDeco=toggleEditPreview;
toggleEditPreview=function(){toggleEditPreviewBeforeDeco();decorateEditable()};
const exitBeforeDeco=exitSiteEditing;
exitSiteEditing=function(f){exitBeforeDeco(f);decorateEditable()};
const undoBeforeContent=undoEdit;
undoEdit=function(){undoBeforeContent();applyContent();render();rebuildPagePicker()};
const resetBeforeContent=resetSiteEdits;
resetSiteEdits=function(){resetBeforeContent();applyContent();render()};
applyContent();render();
