const d=document.body,sc=$(d,'.scroll'),modal=$(d,'.modal'),sheet=$(d,'.sheet'),home=$(d,'#home'),collection=$(d,'#collection');
const stage=$(d,'.stage'),hero=$(d,'.heroArt'),tickets=$(d,'.tickets'),motionButton=$(d,'.motion');
let back=[],returnTo,timer,exp=0,collectionID=-1,idx=0,frame=0,swiped=0;
let manualPause=false,offset=0,visible=true,interval;
const narrow=matchMedia('(max-width:720px)');
paths.pause='M8 5v14M16 5v14';paths.play='M7 4v16l12-8Z';
const groups=sets.map(set=>[...new Set(set)].slice(0,5)),positions=[0,0,0];
const portraits=['hero','duo','duo','people','people','people'];
const portrait=n=>'<span class="portrait n'+n+'"><img draggable="false" alt="" src="'+images[portraits[n]+'.webp']+'"></span>';
const action=(k,text,cmd)=>'<button data-do="'+cmd+'">'+ic(k)+text+'</button>';
const poster=n=>'<button class="book" data-tilt data-do="detail:'+n+'"><span class="cover">'+portrait(n)+badges(n,sets.findIndex(a=>a.includes(n)))+'</span><b>'+info[n][1]+'</b><small>'+info[n][3]+' người · '+info[n][4]+' giờ</small></button>';
$(d,'header').innerHTML='<button class="brand" data-do="home">'+ic('logo')+'Kịch Bản Sát</button><div class="row headTools"><button class="city" data-do="city">'+ic('pin')+'<span>'+city+'</span>'+ic('down')+'</button>'+btn('search','Tìm hồ sơ','search')+'</div>';
$(d,'.nav').innerHTML=action('compass','Khám phá','home')+action('book','Hồ sơ','all')+action('users','Ghép kèo','matches')+action('compass','Tân thủ','guide')+action('ticket','Đặt lịch','booking');
$(d,'.nav button').classList.add('active');
$(d,'.consult').innerHTML='<button data-do="quiz"><span class="fan">'+[3,1,2].map((n,i)=>'<img style="--angle:'+(i-1)*18+'deg" alt="" src="'+images[info[n][0]+'.jpg']+'">').join('')+'</span><strong>Chọn giúp mình</strong><span class="icon">'+ic('arrow')+'</span></button>';

function atmosphere(n){
 const kind=['rain','paper','petals','petals','paper','rain'][n],rain=kind==='rain';
 const bits=Array.from({length:rain?34:9},(_,i)=>{
 const t=(i*37+n*17)%101;
 return '<i style="--x:'+((i*29+15)%114)+'%;--w:'+(5+t*.08)+'px;--dur:'+(rain?1.2+t/130:6+t/23)+'s;--delay:-'+(.23*t)+'s"></i>';
 });
 return '<span class="effects fx'+n+' '+kind+'"><i class="light"></i>'+bits.join('')+'</span>';
}
function scene(n,ticket=false){
 const art=ticket&&n<3&&narrow.matches?'<span class="wide" style="--row:'+n*50+'%"></span>':portrait(n);
 return '<span class="scene">'+art+'</span>'+atmosphere(n);
}
function renderTickets(){
 tickets.innerHTML=groups.map((arr,k)=>'<div class="ticket" role="group" data-tilt data-do="set:'+k+'"><button class="face" data-do="set:'+k+'"><span class="reel">'+arr.map((n,j)=>'<span class="frame '+(j===positions[k]?'current':'')+'">'+scene(n,true)+'</span>').join('')+'<span class="shade"></span><span class="gleam"></span></span><span class="number">XKS — '+digits(k+1)+'</span><span class="ticketText"><strong>'+names[k]+'</strong><span class="icon">'+ic('arrow')+'</span></span><span class="stub"><span class="story"></span><span class="ticks" aria-hidden="true">'+arr.map(()=>'<i></i>').join('')+'</span></span></button></div>').join('');
 groups.forEach((_,k)=>paint(k));layout();
}
function paint(k){
 const el=tickets.children[k],p=positions[k],n=groups[k][p];
 all(el,'.frame').forEach((f,j)=>f.classList.toggle('current',j===p));
 all(el,'.ticks i').forEach((f,j)=>f.classList.toggle('current',j===p));
 $(el,'.story').textContent=info[n][1];$(el,'.face').setAttribute('aria-label',names[k]+' · '+info[n][1]);el.dataset.scenario=n;
}
function rotate(){
 if(home.hidden||manualPause||!visible||document.hidden||!modal.hidden||motion.matches)return;
 const k=desktop.matches?activeCard:offset++%groups.length,el=tickets.children[k],group=groups[k];
 if(source||(!desktop.matches&&matchMedia('(hover:hover)').matches&&el.matches(':hover'))||el.matches(':focus-visible'))return;
 const occupied=groups.map((g,j)=>g[positions[j]]);
 for(let step=1;step<group.length;step++){
 const p=(positions[k]+step)%group.length;
 if(desktop.matches||!occupied.includes(group[p])){positions[k]=p;paint(k);break}
 }
}
function playback(){
 clearInterval(interval);let stop=manualPause||motion.matches;
 motionButton.hidden=motion.matches;
 motionButton.innerHTML=ic(stop?'play':'pause');
 motionButton.title=stop?'Tiếp tục chuyển cảnh':'Tạm dừng chuyển cảnh';
 motionButton.setAttribute('aria-label',motionButton.title);
 d.classList.toggle('paused',stop);
 d.classList.toggle('away',document.hidden||!modal.hidden||(!visible&&!home.hidden));
 if(!stop&&visible&&!document.hidden&&!home.hidden&&modal.hidden)interval=setInterval(rotate,3800);
}
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;playback()}).observe(tickets);
new MutationObserver(playback).observe(modal,{attributes:true,attributeFilter:['hidden']});
motion.addEventListener('change',playback);document.addEventListener('visibilitychange',playback);
narrow.addEventListener('change',renderTickets);
function current(){return groups[collectionID][idx]}
function showScene(i){
 const arr=groups[collectionID];idx=(i+arr.length)%arr.length;
 const n=current(),r=info[n];
 hero.setAttribute('aria-label',r[1]);
 hero.innerHTML='<div class="frame current flash">'+scene(n)+'<div class="shade"></div><div class="gleam"></div></div>';
 $(stage,'.copy').innerHTML='<div class="flash">'+badges(n,collectionID)+'<div class="tag">'+r[2]+'</div><h1 class="'+(r[1].length>18?'long':'')+'">'+r[1]+'</h1>'+facts(n)+'</div>';
 $(stage,'.controls').innerHTML='<button class="read" data-do="detail:'+n+'">Đọc hồ sơ '+ic('arrow')+'</button>'+'<div class="row pager">'+btn('back','Kịch bản trước','prev')+'<small>'+digits(idx+1)+'/'+digits(arr.length)+'</small>'+btn('next','Kịch bản sau','next')+'</div>';
 $(collection,'.picks').innerHTML='<h2>'+names[collectionID]+'</h2><div class="pickRow">'+arr.map((id,j)=>'<button class="pick '+(idx===j?'selected':'')+'" aria-pressed="'+(idx===j)+'" data-do="pick:'+j+'">'+img(id)+'<span><b>'+info[id][1]+'</b><small>'+info[id][3]+' người</small></span></button>').join('')+'</div>';
 sync();layout();
}
const slugs=['moi-ra','dang-hot','de-nhap-mon'],filePage=$(d,'#file'),archive=$(d,'.archive');
history.scrollRestoration='manual';
function route(){
 const [path,filter]=location.hash.slice(1).split('/kich-ban/'),fileID=fileSlugs.findIndex(s=>path==='ho-so/'+s);
 collectionID=slugs.indexOf(path);
 const page=fileID>=0?'file':collectionID>=0?'collection':['ho-so','ghep-keo','doi-ngu-dm','bang-xep-hang','gioi-thieu'].includes(path)?path:'home';
 const state=history.state||{};
 if(!modal.hidden)dismiss();
 clearPin();$(d,'.toast').hidden=true;
 d.dataset.page=page;
 home.hidden=page!=='home';collection.hidden=page!=='collection';filePage.hidden=page!=='file';
 archive.hidden=!['home','collection','ho-so'].includes(page);
 for(const el of all(d,'[data-section]'))el.hidden=page!=='home'&&el.dataset.section!==page;
 for(const b of all(d,'.nav button'))b.classList.toggle('active',b.dataset.do===(page==='file'||page==='ho-so'?'all':page==='ghep-keo'?'matches':'home'));
 if(page==='collection'){
 $(stage,'.stageNav').innerHTML='<button class="back" data-do="up" aria-label="Về trang chủ">'+ic('back')+'Trang chủ</button><div class="tabs">'+names.map((label,k)=>'<button class="'+(collectionID===k?'selected':'')+'" aria-pressed="'+(collectionID===k)+'" data-do="set:'+k+'">'+label+'</button>').join('')+'</div>';
 showScene(state.index??positions[collectionID])
 }
 $(d,'.nav [data-do^="booking"]').dataset.do='booking';
 $(d,'.nav [data-do="matches"]').innerHTML=ic('users')+'Ghép kèo';
 matchID=page==='ghep-keo'?fileSlugs.indexOf(filter):page==='home'?(state.matchID??-1):-1;
 if(page==='file')showProfile(fileID);else filePage.replaceChildren();
 if(page==='ghep-keo'||page==='home')matches();
 const heading=$(sc,'main > :not([hidden]) :is(h1,h2)');
 document.title=(page==='home'?'Hôm nay, bạn muốn là ai?':heading?.textContent||'Khám phá')+' · X Kịch Bản Sát';
 sc.scrollTop=state.y||0;
 if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true})}
 document.fonts.ready.then(layout);
 playback();layout()
}
function go(path,replace=false){
 if(!modal.hidden)dismiss();
 if(location.hash==='#'+path){sc.scrollTop=0;return}
 if(!replace)history.replaceState({...history.state,y:sc.scrollTop,matchID,index:collectionID>=0?idx:null},'');
 history[replace?'replaceState':'pushState']({within:replace?history.state?.within:true},'','#'+path);
 route()
}
function navigate(next){
 if(next===-1)return go('trang-chu');
 go(slugs[next],collectionID>=0)
}
window.addEventListener('hashchange',route);
function layout(){
 if(frame)return;frame=requestAnimationFrame(()=>{
 frame=0;
 if(!home.hidden){
 const index=desktop.matches?Math.min(groups.length-1,Math.max(0,Math.round(-tickets.getBoundingClientRect().top/tickets.firstElementChild.offsetHeight))):0;
 highlight(index)
 }else if(!filePage.hidden&&!source)draw();
 d.classList.toggle('scrolled',sc.scrollTop>42);
 for(const el of all(sc,'.ticket,.heroArt')){
 if(!el.clientHeight)continue;
 const r=el.getBoundingClientRect(),t=el===hero?Math.min(r.height*.08,Math.max(0,-r.top*.23)):Math.min(12,Math.max(-12,(innerHeight/2-r.top-r.height/2)*.055));
 el.style.setProperty('--drift',t+'px');el.style.setProperty('--distance',(r.height+60)+'px');
 el.style.setProperty('--twidth',r.height*3.55+'px')
 }
 })
}
sc.addEventListener('scroll',layout,{passive:true});addEventListener('resize',layout);
let down;
stage.addEventListener('touchstart',e=>down=e.touches[0],{passive:true});
stage.addEventListener('touchend',e=>{
 if(!down)return;
 const x=down.clientX-e.changedTouches[0].clientX,y=down.clientY-e.changedTouches[0].clientY;
 if(Math.abs(x)>45&&Math.abs(x)>Math.abs(y)*1.4){swiped=Date.now();showScene(idx+Math.sign(x))}
 down=null
},{passive:true});
function tilt(e){
 if(motion.matches)return;
 const el=e.target.closest('[data-tilt]');if(!el)return;
 const r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5,k=el===hero?4:10;
 for(const [name,val] of Object.entries({rx:-k*y+'deg',ry:k*x+'deg',px:-x*12+'px',py:-y*8+'px',mx:e.clientX-r.left+'px',my:e.clientY-r.top+'px'}))el.style.setProperty('--'+name,val)
}
function untilt(e){let el=e.target.closest('[data-tilt]');if(el&&!(e.type==='pointerout'&&el.contains(e.relatedTarget)))for(const v of ['rx','ry','px','py','mx','my'])el.style.removeProperty('--'+v)}
for(const type of ['pointerdown','pointermove'])d.addEventListener(type,tilt,{passive:true});
for(const type of ['pointerout','pointercancel','pointerup'])d.addEventListener(type,untilt);
d.addEventListener('click',e=>{
 if(e.target===modal)return dismiss();
 if(Date.now()-swiped<350&&stage.contains(e.target))return;
 const b=e.target.closest('[data-do]');
 const pin=e.target.closest('[data-pin]');
 if(pin)return pinClick(pin);
 if(source){clearPin();draw()}
 if(!b){if(hero.contains(e.target))go('ho-so/'+fileSlugs[current()]);return}
 const cmd=b.dataset.do,[a,id]=cmd.split(':'),n=Number(id);
 if(a==='detail')return go('ho-so/'+fileSlugs[n]);
 if(a==='all')return go('ho-so');
 if(a==='up')return history.state?.within?history.back():go(filePage.hidden?'trang-chu':'ho-so',true);
 if(a==='jump')return activeCard===n?navigate(n):jump(n);
 if(a==='matches'){
 if(!filePage.hidden){return go('ghep-keo/kich-ban/'+fileSlugs[+filePage.dataset.id])}
 return go('ghep-keo')
 }
 if(profileAction(a,id))return;
 if(a==='page')return go(id);
 if(extraAction(a,id))return;
 if(a==='motion'){manualPause=!manualPause;playback();return}
 if(a==='home')return navigate(-1);
 if(a==='set')return navigate(n);
 if(a==='next'||a==='prev'||a==='pick'){
 showScene(a==='pick'?n:idx+(a==='next'?1:-1));
 if(a==='pick')sc.scrollTo({top:0,behavior:motion.matches?'instant':'smooth'});
 else $(stage,'[data-do="'+a+'"]').focus({preventScroll:true});return
 }
 if(a==='close')return dismiss();
 if(a==='return'){back.pop();return show(back.at(-1),true)}
 if(a==='restart'){back=[];return show('quiz')}
 if(a==='place'){city=cities[n];branch=-1;setMatch(-1);updateVenue();sync();dismiss();return}

 show(cmd)
});
setupDesk();setupExtras();renderTickets();route();sync();

