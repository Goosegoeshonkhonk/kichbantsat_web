const byBranch=[[0,1,2,5],[1,3,4,5],[4,2,3],[0,3],[2,5]];
let branch=-1,sorting=0;
const localBranch=l=>places[l][1]===cities.indexOf(city)&&(branch===-1||branch===l);
const available=n=>byBranch.some((ids,l)=>localBranch(l)&&ids.includes(n));
const hostBranch=h=>places.findIndex(([label])=>label===h[1]);
function branches(){
 const list=places.flatMap(([,c],i)=>c===cities.indexOf(city)?[i]:[]);
 const choices=list.length>1?[-1,...list]:list;
 return '<div class="branchBar">'+choices.map(i=>'<button data-do="branch:'+i+'" aria-pressed="'+(branch===i||list.length===1)+'">'+(i===-1?'Tất cả cơ sở':places[i][0])+'</button>').join('')+'</div>'
}
function updateVenue(){
 const dm=section('doi-ngu-dm');
 dm.innerHTML=heading('doi-ngu-dm','Đội ngũ DM')+branches()+'<p class="disclaimer">Chân dung, hồ sơ và nhận xét minh họa</p><div class="hostGrid">'+hosts.map((h,id)=>localBranch(hostBranch(h))?hostCard(id):'').join('')+'</div>';
 const sectionEl=$(d,'.archive');
 sectionEl.innerHTML='<div class="sectionHead"><h2>Kho hồ sơ</h2><button data-do="all">Tất cả '+ic('arrow')+'</button></div>'+branches()+'<div class="library">'+[3,5,4,0,1,2].filter(available).map(poster).join('')+'</div>';
 matches();
 if(!filePage.hidden)$(filePage,'.reading').outerHTML=reading(+filePage.dataset.id)
}
function storyFilter(){
 const filter=info.map((r,n)=>available(n)||n===matchID?'<option value="'+n+'" '+(matchID===n?'selected':'')+'>'+r[1]+'</option>':'').join('');
 return '<label class="storySelect">'+ic('book')+'<select aria-label="Kịch bản muốn ghép" id="storyFilter"><option value="-1">Tất cả kịch bản</option>'+filter+'</select>'+ic('down')+'</label>'
}
function setMatch(n){
 matchID=n;
 if(d.dataset.page==='ghep-keo')history.replaceState(history.state,'','#ghep-keo'+(n<0?'':'/kich-ban/'+fileSlugs[n]));
 matches()
}
function matches(){
 const sectionEl=section('ghep-keo');
 const free=g=>info[g[0]][3]-g[4];
 const time=([,,day,hour])=>day*24+hour;
 const list=games.filter(g=>localBranch(g[1])&&free(g)>0&&(matchID===-1||matchID===g[0]));
 list.sort((a,b)=>(sorting===1?free(a)-free(b):sorting===2?info[a[0]][1].localeCompare(info[b[0]][1],'vi'):0)||time(a)-time(b));
 const valid=matchID===-1||available(matchID);
 sectionEl.innerHTML='<div class="sectionHead"><h2>Ghép kèo</h2><button class="primary" data-do="'+(valid?'newgame':'city')+'">'+(valid?'+ Mở kèo mới':'Đổi thành phố')+'</button></div>'+
 branches()+'<div class="sortRow">'+storyFilter()+filters(['Sớm nhất','Sắp đủ','Tên A–Z'],'sorting',sorting)+'</div>'+
 '<div class="games" aria-live="polite">'+(list.map(g=>{
 const [n,l,day,hour,count]=g,max=info[n][3],left=free(g);
 return '<article class="lit"><button class="gameTitle" data-do="detail:'+n+'"><span class="gameArt">'+portrait(n)+'</span><span class="session">'+when(day,hour)+'</span><span class="gameCopy"><b>'+info[n][1]+'</b>'+ic('pin')+places[l][0]+'</span></button>'+
 '<div class="tear"><div><span class="seats" aria-label="'+count+' trên '+max+' người">'+Array.from({length:max},(_,j)=>'<i class="'+(j<count?'filled':'')+'"></i>').join('')+'</span><small>Thiếu '+left+' người</small></div><button class="join" data-do="join:'+games.indexOf(g)+'">Vào kèo '+ic('arrow')+'</button></div></article>'
 }).join('')||'<p>'+(valid?'Chưa có kèo phù hợp. Bạn có thể mở kèo mới.':'Hồ sơ này chưa có ở cơ sở đã chọn. Hãy đổi cơ sở hoặc thành phố.')+'</p>')+'</div><p class="disclaimer">Ca minh họa · Không giữ chỗ thật. Thông tin liên hệ chỉ dành cho tiệm.</p>';
 $(sectionEl,'select').onchange=e=>{setMatch(+e.target.value);$(d,'#storyFilter').focus({preventScroll:true})}
}
function gameFields(f){
 for(const option of f.place.options)option.disabled=option.hidden=!localBranch(+option.value)||(matchID>=0&&!byBranch[+option.value].includes(matchID));
 f.place.value=[...f.place.options].find(o=>!o.disabled).value;
 function selectStory(){
 for(const option of f.story.options)option.disabled=option.hidden=!byBranch[+f.place.value].includes(+option.value);
 if(matchID>=0){f.story.value=matchID;f.story.disabled=true}
 else if(f.story.selectedOptions[0]?.disabled||!f.story.value)f.story.value=[...f.story.options].find(o=>!o.disabled).value;
 f.story.onchange()
 }
 f.place.onchange=selectStory;selectStory()
}
function lamp(e){
 const el=e.target.closest('.lit,.cover,.print,.pick,.folder,.evidence button,.reel');
 if(!el||motion.matches)return;
 const rect=el.getBoundingClientRect();
 el.style.setProperty('--lamp-x',e.clientX-rect.left+'px');
 el.style.setProperty('--lamp-y',e.clientY-rect.top+'px')
}
document.addEventListener('pointermove',lamp,{passive:true});
document.addEventListener('pointerdown',lamp,{passive:true});
