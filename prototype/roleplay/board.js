const desktop=matchMedia('(min-width:901px)');
const fileSlugs=['vu-nha-quan','nien-luan','100-cach-chet-cua-nguoi-yeu-cu','thuoc-duoc-den','yandere-3','thong-bao-tim-nguoi'];
const clues=[
 ['Phòng khóa trái','Sáu vị khách','Nếu chẳng ai ra ngoài, ai đã khóa cửa?'],
 ['Chiếc đồng hồ','Vòng lặp','Để ý thứ duy nhất không lặp lại.'],
 ['Một đêm','Năm lời kể','Thử xếp các lời kể theo thứ tự thời gian.'],
 ['Hoa đen','Hiện trường','Có ai đã đến trước khi hoa rơi?'],
 ['Ký ức','Sáu người','Hai người có thể nhớ cùng một chuyện khác nhau đến đâu?'],
 ['Tờ thông báo','Người trở về','Ai là người cuối cùng còn nhớ gương mặt ấy?']
];
function badges(n,only){
 const labels=only==null?sets.flatMap((a,i)=>a.includes(n)?[i]:[]):[only];
 return '<span class="badges">'+labels.map(k=>'<span class="badge kind'+k+'">'+names[k]+'</span>').join('')+'</span>'
}
let activeCard=0,source=null,drag=null;
function setupDesk(){
 $(home,'.deskRail').innerHTML='<nav class="collectionNav" aria-label="Bộ sưu tập">'+names.map((name,i)=>'<button data-do="jump:'+i+'"><small>'+digits(i+1)+'</small>'+name+'</button>').join('')+'<i></i></nav>';
}
function highlight(k){
 const rail=$(home,'.collectionNav');
 activeCard=k;
 if(!desktop.matches)return;
 const active=rail.children[k];
 if(!active.hasAttribute('aria-current')){
  $(rail,'[aria-current]')?.removeAttribute('aria-current');
  active.setAttribute('aria-current','true')
 }
 rail.style.setProperty('--offset',active.offsetLeft+'px');
 rail.style.setProperty('--length',active.offsetWidth+'px')
}
function jump(k){
 if(desktop.matches){
 tickets.children[k].scrollIntoView({behavior:motion.matches?'instant':'smooth',block:'start'});
 }else navigate(k)
}
function wire(){
 return '<svg class="wire" aria-hidden="true"><path/></svg>'
}
function clearPin(){
 source?.classList.remove('armed');source=null;drag=null;
 d.classList.remove('wiring')
}
function draw(pointer){
 const board=$(d,'.evidence');
 if(!board)return;
 const svg=$(board,'.wire'),r=svg.getBoundingClientRect();
 const start=source||$(board,'[data-pin=start]');
 const end=$(board,'[data-pin=end]');
 const point=b=>{
 const box=($(b,'.pin')||b).getBoundingClientRect();
 return [box.left+box.width/2-r.left,box.top+box.height/2-r.top]
 };
 const [x,y]=point(start);
 const [u,v]=pointer?[pointer.clientX-r.left,pointer.clientY-r.top]:point(source?start:end);
 const linked=board.classList.contains('linked');
 const bend=12;
 const line='M'+x+' '+y+' Q'+((x+u)/2+bend)+' '+((y+v)/2+18)+' '+u+' '+v;
 for(const path of svg.children)path.setAttribute('d',linked||source?line:'')
}
function arm(b){
 clearPin();source=b;b.classList.add('armed');d.classList.add('wiring');draw()
}
function connect(b){
 if(!source||source===b){clearPin();draw();return}
 clearPin();
 b.closest('.evidence').classList.add('linked');draw()
}
function pinClick(b){
 if(source)return connect(b);
 if(b.closest('.linked')){b.closest('.linked').classList.remove('linked');draw();return}
 arm(b)
}
document.addEventListener('pointerdown',e=>{
 const b=e.target.closest('[data-pin]');
 if(!b||e.button!==0||!e.isPrimary)return;
 drag={b,x:e.clientX,y:e.clientY,id:e.pointerId};
 b.setPointerCapture(e.pointerId);
});
document.addEventListener('pointermove',e=>{
 if(drag?.id===e.pointerId&&!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>6){
 const prev=drag;arm(drag.b);drag=prev;drag.moved=true
 }
 if(source&&(drag?.moved||e.pointerType==='mouse'))draw(e)
});
document.addEventListener('pointercancel',()=>{clearPin();draw()});
document.addEventListener('pointerup',e=>{
 if(drag?.id!==e.pointerId)return;
 if(drag.moved){
 const b=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-pin]');
 if(b)connect(b);else{clearPin();draw()}
 // Suppress only the synthetic click that follows a drag.
 const cancel=ev=>{ev.preventDefault();ev.stopImmediatePropagation()};
 document.addEventListener('click',cancel,{once:true,capture:true});
 setTimeout(()=>document.removeEventListener('click',cancel,true),0)
 }
 drag=null
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&source){clearPin();draw()}
});
function renderFile(n){
 const r=info[n],c=clues[n],file=$(d,'#file');
 const meter=(name,v)=>'<span>'+name+' <b>'+v+'/5</b><i style="--value:'+v*20+'%"></i></span>';
 file.innerHTML='<div class="heroArt" data-tilt><div class="frame current flash">'+scene(n)+'<div class="shade"></div></div></div>'+
 '<div class="fileTop row between"><button data-do="up">'+ic('back')+' Quay lại</button><button data-do="all">'+ic('grid')+' Kho hồ sơ</button></div>'+
 '<article class="folder flash"><div class="tab">HỒ SƠ / '+digits(n+1)+'</div>'+
 '<div class="row between">'+badges(n)+'<small>'+r[7]+'+</small></div><h1 class="'+(r[1].length>18?'long':'')+'">'+r[1]+'</h1>'+
 '<div class="genre">'+r[2]+'</div>'+facts(n)+'<p>'+r[6]+'</p><div class="meters">'+meter('Độ khó',r[8])+meter('Kinh dị',r[9])+'</div>'+
 '<div class="controls"><button class="primary" data-do="booking:'+n+'">Đặt lịch '+ic('ticket')+'</button>'+'</div></article>'+
 '<div class="evidence board">'+['start','end'].map((key,i)=>'<button data-pin="'+key+'"><i class="pin"></i>'+c[i]+'</button>').join('')+wire()+
 '<p aria-live="polite"><span>Chạm hai tờ giấy hoặc kéo dây để nối manh mối</span><em>'+c[2]+'</em></p></div>';
 sync()
}
