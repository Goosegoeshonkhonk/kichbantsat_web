const section=k=>$(d,'[data-section="'+k+'"]');
const places=[['Trần Đại Nghĩa',0],['Nguyễn Chí Thanh',0],['Thủ Đức',1],['Hải Phòng',2],['Bắc Ninh',3]];
const games=[[0,0,1,19,3],[1,1,2,15,4],[4,2,3,20,2],[2,0,4,14,2],[3,1,2,20,2],[5,1,3,19,4],[1,0,4,10,3],[3,2,1,19,4],[0,3,2,15,3]];
let matchID=-1,market=0,period=0;
const labels=['ca chơi','lượt khách','hoạt động'];
let figures=['10k','1+ triệu','Gần 10 năm'];
const chart=[[[0,3,2,1,4,5],[3,1,2,4,0,5],[2,4,0,5,3,1],[1,5,0,3,2,4]],[[1,0,4,3,2,5],[4,3,5,2,0,1],[5,0,1,4,2,3],[3,4,0,1,2,5]]];
const hosts=[['An','Trần Đại Nghĩa','Án phòng kín',0],['Vy','Nguyễn Chí Thanh','Kinh dị',3],['Lâm','Thủ Đức','Tranh luận',2],['Linh','Hải Phòng','Án phòng kín',0],['Minh','Bắc Ninh','Tâm linh nhẹ',5],['Hạ','Nguyễn Chí Thanh','Suy luận',1],['Kha','Trần Đại Nghĩa','Nhập vai',5]];
const heading=(id,label)=>'<div class="sectionHead"><h2>'+label+'</h2><button data-do="page:'+id+'">Xem trang '+ic('out')+'</button></div>';
function setupExtras(){
 try{
 const v=JSON.parse(localStorage.getItem('xks-demo-stats'));
 if(Array.isArray(v)&&v.length===3&&v.every(x=>typeof x==='string'&&x.length<=18))figures=v
 }catch{}
 section('gioi-thieu').innerHTML='<div class="figures"></div>'+heading('gioi-thieu','Kịch Bản Sát là gì?')+
 '<div class="about"><div><p>Bạn nhận một vai và một bí mật. Người ngồi đối diện có thể là đồng minh, cũng có thể đang giấu bạn một phần câu chuyện. Cả bàn cùng đọc, trò chuyện và lần theo manh mối.</p><p>Số người và thời lượng tùy từng hồ sơ. Lần đầu chơi, cứ đến với một chút tò mò.</p></div><div><h3>X Kịch Bản Sát</h3><p>Ở X, có đêm bạn đi tìm thủ phạm, có đêm bạn trở về một triều đại cũ. Người dẫn chuyện (DM) sẽ đưa bạn vào vai, chia manh mối và giữ nhịp cho cả bàn.</p><button data-do="page:doi-ngu-dm">Gặp đội ngũ DM '+ic('arrow')+'</button></div></div>';

 renderStats();rankings();updateVenue()
}
function renderStats(){
 const box=$(d,'.figures');box.replaceChildren();
 figures.forEach((v,i)=>{
 const el=document.createElement('span'),b=document.createElement('b');b.textContent=v;el.append(b,labels[i]);box.append(el)
 })
}
const filters=(labels,cmd,current)=>'<div class="filters">'+labels.map((x,i)=>'<button data-do="'+cmd+':'+i+'" aria-pressed="'+(current===i)+'">'+x+'</button>').join('')+'</div>';
function rankings(){
 const order=chart[market][period];
 const top=order.slice(0,3).map((n,i)=>'<button class="winner rank'+(i+1)+'" data-tilt data-do="detail:'+n+'" aria-label="Hạng '+(i+1)+' · '+info[n][1]+'"><span class="print">'+portrait(n)+'<span class="gleam"></span><em>'+(i+1)+'</em></span><b>'+info[n][1]+'</b><small>'+info[n][2]+'</small></button>').join('');
 section('bang-xep-hang').innerHTML=heading('bang-xep-hang','Bảng xếp hạng kịch bản')+
 '<div class="row between split">'+filters(['Việt Nam','Trung Quốc'],'market',market)+filters(['Ngày','Tháng','Quý','Năm'],'period',period)+'</div>'+
 '<div class="podium" aria-live="polite">'+top+'</div><div class="ranks">'+order.slice(3).map((n,i)=>'<button data-do="detail:'+n+'"><em>'+digits(i+4)+'</em>'+img(n)+'<span><b>'+info[n][1]+'</b><small>'+info[n][2]+'</small></span>'+ic('next')+'</button>').join('')+'</div><p class="disclaimer">Bảng minh họa · Chưa kết nối nguồn xếp hạng</p>'
}
function when(day,hour){
 const t=new Date();t.setDate(t.getDate()+day);return digits(t.getDate())+'/'+digits(t.getMonth()+1)+' · '+digits(hour)+':00'
}
function extraAction(a,id){
 const i=+id;
 if(a==='branch'){
 const container=document.activeElement.closest('section');
 branch=i;
 if(matchID>=0&&!available(matchID))setMatch(-1);
 updateVenue();$(container||d,'[data-do="branch:'+i+'"]')?.focus({preventScroll:true});return true
 }
 else if(a==='sorting'){sorting=i;matches()}
 else if(a==='market'||a==='period'){if(a==='market')market=i;else period=i;rankings()}
 else return false;
 $(d,'[data-do="'+a+':'+id+'"]').focus({preventScroll:true});return true
}
function extraSheet(a,n){
 const options=(title,k,items)=>'<label>'+title+'<select name="'+k+'">'+items.map((v,i)=>'<option value="'+i+'">'+v+'</option>').join('')+'</select></label>';
 if(a==='stats')return ['Chỉ số trang chủ','<form id="statsForm">'+labels.map((x,i)=>'<label>'+x+'<input required maxlength="18" name="stat'+i+'"></label>').join('')+'<button class="primary">Lưu trên trình duyệt</button></form>'];
 const game=games[n],create=a==='newgame';
 const fields=create?options('Cơ sở','place',places.map(([x,i])=>x+' · '+cities[i]))+options('Hồ sơ','story',info.map(x=>x[1]))+options('Ca mẫu','day',[1,2,3,4].map(i=>when(i,19))):'<p>'+info[game[0]][1]+' · '+places[game[1]][0]+' · '+when(game[2],game[3])+'</p>';
 return [create?'Mở kèo mới':'Vào kèo','<form id="gameForm">'+fields+'<label>Số người đi cùng bạn, tính cả bạn<input type="number" name="count" required min="1" value="1"></label>'+options('Liên hệ mẫu','contact',['Zalo · 09•• ••• •••','Facebook · Người chơi mẫu'])+'<p>Chỉ mô phỏng trong phiên này. Không gửi thông tin cho tiệm.</p><button class="primary">'+(create?'Mở kèo thử':'Tham gia thử')+'</button></form>']
}
function bindForms(n){
 const stats=$(sheet,'#statsForm'),game=$(sheet,'#gameForm');
 if(stats){
 figures.forEach((v,i)=>stats.elements['stat'+i].value=v);
 stats.onsubmit=e=>{
 e.preventDefault();const v=Array.from(new FormData(stats).values(),s=>s.trim());
 if(!v.every(Boolean))return toast('Nhập đủ ba chỉ số');
 figures=v;renderStats();dismiss();
 try{localStorage.setItem('xks-demo-stats',JSON.stringify(v));toast('Đã lưu chỉ số demo')}catch{toast('Đã đổi trong phiên này')}
 };return
 }
 if(!game)return;
 const f=game.elements,create=!!f.story;
 const max=()=>create?info[+f.story.value][3]-1:info[games[n][0]][3]-games[n][4];
 function limit(){f.count.max=max()}
 if(create){f.story.onchange=limit;gameFields(f)}else limit()
 game.onsubmit=e=>{
 e.preventDefault();limit();if(!game.reportValidity())return;
 const count=+f.count.value;
 if(create){
 const l=+f.place.value;
 games.unshift([+f.story.value,l,+f.day.value+1,19,count])
 }else games[n][4]+=count;
 dismiss();matches();toast(create?'Đã mở kèo thử':max()?'Đã vào kèo thử':'Kèo thử đã đủ người')
 }
}
