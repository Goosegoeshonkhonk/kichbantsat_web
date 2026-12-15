function toast(s){let box=$(d,'.toast');box.hidden=false;box.textContent=s;clearTimeout(timer);timer=setTimeout(()=>box.hidden=true,1100)}
function dismiss(){modal.hidden=true;sc.inert=false;$(d,'.nav').inert=false;back=[];returnTo?.focus({preventScroll:true})}
function list(arr){return arr.map(n=>'<button class="item" data-do="detail:'+n+'">'+img(n)+'<span>'+info[n][1]+'<small>'+info[n][3]+' người · '+info[n][4]+' giờ · từ '+info[n][5]+'k</small></span>'+ic('next')+'</button>').join('')||'<p>Không có hồ sơ phù hợp.</p>'}
function show(action,restore=false){$(d,".toast").hidden=true;if(modal.hidden){returnTo=document.activeElement;sc.inert=true;$(d,'.nav').inert=true;modal.hidden=false}
if(!restore)back.push(action);const [a,id]=action.split(':'),n=Number(id),row=info[n];let title='',body='',each=(arr,cmd)=>arr.map((l,i)=>'<button class="item" data-do="'+cmd+':'+i+'"><span>'+l+'</span>'+ic(cmd==='place'&&l===city?'done':'next')+'</button>').join('');


if(a==='search'){title='Kho hồ sơ';body='<input type="search" aria-label="Tìm kịch bản" placeholder="Tìm kịch bản…"><div class="results">'+list(info.flatMap((_,i)=>available(i)?[i]:[]))+'</div>'}
if(a==='guide'){title='Lần đầu chơi Kịch Bản Sát?';body=guide()}
if(a==='host')[title,body]=hostSheet(n,+action.split(':')[2]);
if(a==='city'){title='Chọn thành phố';body=each(cities,'place')}
if(a==='quiz'){title='Bạn đã chơi mấy kịch bản?';body='<div class="choices">'+['0–2 kịch bản','3–5 kịch bản','6–12 kịch bản','Trên 12 kịch bản'].map((t,i)=>'<button data-do="mood:'+i+'">'+t+'</button>').join('')+'</div>'}
if(a==='mood'){exp=n;title='Hôm nay thích gì?';body=(n===0?'<button class="join" data-do="guide">Lần đầu chơi? Xem hướng dẫn '+ic('arrow')+'</button>':'')+'<div class="choices">'+['Suy luận','Kinh dị','Tranh luận','Không kinh dị'].map((t,i)=>'<button class="pic" style="background-image:url('+images[['nhaquan','thuocduoc','nyc','timnguoi'][i]+'.jpg']+')" data-do="result:'+i+'"><b>'+t+'</b></button>').join('')+'</div>'}
if(a==='result'){title='Tiệm chọn cho bạn';body='<p>'+[exp<2?'Bắt đầu với manh mối vừa sức.':'Thử thách với những lớp suy luận khó hơn.','Không khí rùng rợn, có yếu tố siêu nhiên.','Cùng tranh luận để tìm ra ai nói thật.','Mức kinh dị 0/5.'][n]+'</p>'+list([exp<2?[5,4]:[0,1],[3],[2],[2]][n])+'<button class="primary" data-do="restart">Chọn lại</button>'}
if(a==='booking')[title,body]=bookingSheet(n);
if(['join','newgame','stats'].includes(a))[title,body]=extraSheet(a,n);
sheet.innerHTML='<div class="sheetTop row">'+(back.length>1?btn('back','Trở về','return'):'')+'<h2>'+title+'</h2>'+btn('close','Đóng','close')+'</div>'+body+'<small class="mark">Dữ liệu minh họa</small>';sheet.setAttribute('aria-label',title);sheet.scrollTop=0;sync();$(sheet,'[data-do="close"]').focus({preventScroll:true});if(a==='search')$(sheet,'input').focus({preventScroll:true});
bindForms(n);bindBooking(n,+action.split(":")[2]);const input=$(sheet,'input[type=search]');if(input){let clean=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replaceAll('đ','d');input.oninput=()=>{$(sheet,'.results').innerHTML=list(info.map((_,i)=>i).filter(i=>available(i)&&clean(info[i][1]+' '+info[i][2]).includes(clean(input.value.trim()))))}}
}
d.addEventListener('keydown',e=>{if(modal.hidden)return;if(e.key==='Escape'){dismiss();return}if(e.key==='Tab'){const nodes=all(sheet,'button,input,select');let i=nodes.indexOf(document.activeElement);if((e.shiftKey&&i===0)||(!e.shiftKey&&i===nodes.length-1)){e.preventDefault();nodes[e.shiftKey?nodes.length-1:0].focus()}}});
