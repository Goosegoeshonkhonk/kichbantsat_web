const bios=[
 ['Điềm tĩnh, thích gỡ từng nút thắt','An chờ cả bàn nói hết rồi mới hỏi đúng một câu làm tụi mình đổi hướng.',0],
 ['Kể chậm, giỏi tạo không khí','Vy biết lúc nào cần im lặng. Đoạn cuối cả bàn nín thở.',3],
 ['Hoạt náo, thích màn đối đáp','Lâm kéo cả đứa ít nói nhất nhóm mình vào cuộc.',4],
 ['Lắng nghe, dẫn dắt bằng câu hỏi','Mình tự tìm được đáp án mà không thấy bị gợi ý quá tay.',5],
 ['Gần gũi, hợp người mới','Minh chia nhỏ luật nên mình bắt nhịp ngay từ vòng đầu.',2],
 ['Mạch lạc, giỏi xâu chuỗi thời gian','Hạ tóm tắt đúng lúc nên tụi mình không lạc giữa các mốc giờ.',1],
 ['Giàu cảm xúc, nhập vai tự nhiên','Kha tạo khoảng lặng vừa đủ để cả bàn kịp cảm nhận.',5]
];
const tips=[
 'Hãy thử kể lại đêm đó từ chỗ đứng của từng người.',
 'Mỗi vòng, hãy ghi lại một chi tiết khác đi.',
 'Chọn một kỷ niệm để kể trước. Chuyện còn lại sẽ tự nối vào.',
 'Đừng vội bỏ qua những thứ xuất hiện ở cả hai hiện trường.',
 'Khi hai ký ức đối nhau, hãy hỏi xem mỗi người đang muốn bảo vệ ai.',
 'Cứ bắt đầu từ gương mặt bạn nhớ nhất trong bức ảnh.'
];
function localHosts(n){
 return hosts.flatMap((h,id)=>localBranch(hostBranch(h))&&byBranch[hostBranch(h)].includes(n)?[id]:[]).sort((a,b)=>Number(hosts[b][3]===n)-Number(hosts[a][3]===n))
}
function hostCard(id,n){
 const [name,place,genre,fav]=hosts[id],bio=bios[id];
 const full=n===undefined,story=full?fav:n;
 return '<article class="hostCard lit"><button class="hostBio" data-do="host:'+id+':'+story+'"><span class="photo">'+portrait(bio[2])+'</span><span><b>DM '+name+(full||fav!==story?'':' <small class="label">DM tủ</small>')+'</b><small>'+place+'</small><em>'+genre+'</em></span>'+ic('next')+'</button>'+
 (full?'<p>'+bio[0]+'</p><button class="favorite" data-do="detail:'+fav+'">Kịch bản tủ · '+info[fav][1]+'</button>':'<p>“'+(id===localHosts(n)[0]?tips[n]:clues[n][2])+'”</p>')+
 '<div class="hostActions"><button data-do="host:'+id+':'+story+'">Xem đánh giá</button><button data-do="booking:'+story+':'+id+'">Chọn DM '+ic('arrow')+'</button></div></article>'
}
function hostSheet(id,n){
 const h=hosts[id],bio=bios[id],l=hostBranch(h);
 return ['DM '+h[0],'<div class="hostIntro"><span class="photo">'+portrait(bio[2])+'</span><span>'+h[1]+' · '+h[2]+'<p>'+bio[0]+'</p></span></div><h3>Nhận xét minh họa</h3><blockquote>“'+bio[1]+'”</blockquote><h3>Chọn kịch bản để đặt với DM '+h[0]+'</h3>'+[n,...byBranch[l].filter(x=>x!==n)].map(x=>'<button class="item" data-do="booking:'+x+':'+id+'">'+img(x)+'<span>'+info[x][1]+(x===h[3]?'<small>Kịch bản tủ</small>':'')+'</span>'+ic('ticket')+'</button>').join('')]
}
const steps=[['book','Chọn kịch bản','Chọn theo gu và số người. Đi lẻ thì tìm một kèo còn chỗ.'],['users','Nhận vai','DM giải thích luật. Bạn đọc phần của mình và giữ kín bí mật nhân vật.'],['search','Tìm manh mối','Nghe lời kể, hỏi lại điều chưa rõ. Nếu bí, cứ nhờ DM gợi ý.'],['done','Mở nút thắt','Cả bàn đưa ra lựa chọn hoặc bỏ phiếu. DM cùng bạn ghép lại câu chuyện.']];
function guide(){
 return '<div class="guideSteps">'+steps.map(([icon,title,body],i)=>'<article>'+ic(icon)+'<h3>'+digits(i+1)+' · '+title+'</h3><p>'+body+'</p></article>').join('')+'</div><button class="primary" data-do="set:2">Xem bộ dễ nhập môn '+ic('arrow')+'</button>'
}
function bookingSheet(n){
 if(!info[n])return ['Chọn kịch bản',list(info.flatMap((_,i)=>available(i)?[i]:[])).replaceAll('detail:','booking:')];
 if(!available(n))return [info[n][1],'<p>Chưa có lịch cho hồ sơ này ở cơ sở đã chọn.</p><button class="primary" data-do="city">Đổi địa điểm</button>'];
 return ['Đặt lịch chơi','<div class="item">'+img(n)+'<span>'+info[n][1]+'<small>'+city+' · '+info[n][3]+' người</small></span></div>'+
 '<form id="demoBooking"><label>Cơ sở<select name="venue"></select></label><label>Ngày và giờ<select name="slot"></select></label><label>Người dẫn<select name="dm"></select></label><label class="begin"><input type="checkbox" name="newbie">Đây là lần đầu mình chơi</label><div class="learn" hidden>'+guide()+'</div><p>Ca mẫu · Không thu thông tin liên hệ hoặc giữ chỗ thật.</p><button class="primary">Xem lại lịch đã chọn</button></form>']
}
function bindBooking(n,selected){
 const form=$(sheet,'#demoBooking');if(!form)return;
 const {venue,slot,dm,newbie}=form.elements,ids=localHosts(n);
 const sites=[...new Set(ids.map(id=>hostBranch(hosts[id])))];
 const option=(v,t)=>'<option value="'+v+'">'+t+'</option>';
 venue.innerHTML=sites.map(l=>option(l,places[l][0])).join('');
 const availableDM=()=>ids.filter(id=>hostBranch(hosts[id])===+venue.value);
 function schedule(){
 const people=availableDM();
 slot.innerHTML=people.map((id,i)=>option(id,when(i+1,19)+' · DM '+hosts[id][0])).join('');
 if(people.includes(selected))slot.value=selected;
 staff();
 }
 function staff(){
 const id=+slot.value;
 dm.innerHTML=option(-1,'Tiệm xếp giúp mình')+option(id,'DM '+hosts[id][0]+' · '+hosts[id][2]);
 if(selected===id)dm.value=id
 }
 if(ids.includes(selected))venue.value=hostBranch(hosts[selected]);
 schedule();
 venue.onchange=()=>{selected=-1;schedule()};slot.onchange=()=>{selected=-1;staff()};
 newbie.onchange=()=>$(form,'.learn').hidden=!newbie.checked;
 form.onsubmit=e=>{
 e.preventDefault();
 const selectedName=dm.value==='-1'?'Tiệm xếp DM':'DM '+hosts[+dm.value][0];
 form.innerHTML='<h3>Lịch đã chọn · Bản thử</h3><p>'+places[+venue.value][0]+' · '+when(slot.selectedIndex+1,19)+'<br>'+selectedName+(newbie.checked?'<br>Cần hướng dẫn lần đầu':'')+'</p><p>Chưa gửi yêu cầu hoặc giữ chỗ.</p><button type="button" class="primary" data-do="close">Xong</button>'
 }
}
