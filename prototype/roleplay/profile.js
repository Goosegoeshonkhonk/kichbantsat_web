const notes=[
 ['Lời khai sau cánh cửa','Bạn và năm người cùng trở lại quán trọ. Hãy dựng dòng thời gian của từng vị khách, so lời khai rồi kiểm tra xem ai có thể bước qua cánh cửa ấy.','Nhóm thích vẽ sơ đồ, tranh luận về thời điểm và kiểm tra từng giả thuyết.','Mình tưởng chỉ cần tìm chìa khóa. Đến khi cả bàn vẽ lại sơ đồ quán trọ, ai cũng đổi ý.','Nên mang theo giấy để ghi lại từng mốc giờ.'],
 ['Một ngày trở lại','Cả bàn đi qua cùng một khoảng thời gian nhiều lần. Bạn phải nhận ra chi tiết nào đã thay đổi và lần theo hệ quả của mỗi lựa chọn.','Nhóm quen đọc nhiều thông tin, thích ghi chú và suy luận nhiều lớp.','Lần lặp thứ hai làm mình muốn đọc lại từng câu ở màn đầu.','Phần đầu chậm vừa đủ để cả nhóm làm quen với quy luật.'],
 ['Năm phiên bản của một cuộc tình','Mỗi người giữ một ký ức riêng về cùng một người yêu cũ. Khi ghép chúng lại, một câu chuyện vừa hài hước vừa khó xử bắt đầu lộ ra.','Nhóm thích đối đáp, ứng biến và kể chuyện, kể cả người lần đầu nhập vai.','Mới vài phút mà cả bàn đã tranh nhau kể tội người yêu cũ.','Mình không quen diễn, nhưng vào cuộc bằng một câu hỏi là đủ.'],
 ['Dấu hoa trên hiện trường','Một cánh hoa nối những nơi tưởng như chẳng liên quan. Cả nhóm quyết định lần theo ai trước khi dấu vết biến mất.','Nhóm thích bầu không khí căng thẳng, yếu tố tâm linh và nhịp kể chậm.','Khoảng lặng giữa hai lời kể còn làm mình hồi hộp hơn lúc tìm thấy hoa.','Nên báo DM trước nếu bạn nhạy cảm với âm thanh.'],
 ['Những khoảng trống trong ký ức','Bạn nhận lại một phần quá khứ của sáu người. Càng lắng nghe nhau, ranh giới giữa điều từng xảy ra và điều mỗi người muốn tin càng mờ.','Nhóm thích đào sâu động cơ, đặt câu hỏi chéo và giữ bí mật đến phút cuối.','Cùng một sự việc mà mỗi người nhớ một cách khác hẳn.','Phần hay nhất với mình là lúc đối chiếu từng lời kể.'],
 ['Người lạ trong ảnh cũ','Một người tự nhận mình chính là nhân vật trong tờ thông báo. Bạn có trong tay vài mẩu ký ức rời rạc và phải tìm xem ai còn nhớ họ.','Người thích bí ẩn đời thường, một chút tâm linh và cùng nhau ráp nối manh mối.','Mình cứ quay lại nhìn bức ảnh sau mỗi lượt kể.','Có chút rờn rợn nhưng mình vẫn theo kịp ngay lần chơi đầu.']
];

const periodNames=['Ngày','Tháng','Quý','Năm'];
function placement(n){
 return '<div class="positions">'+['Việt Nam','Trung Quốc'].map((marketName,i)=>'<div><span>'+marketName+'</span><b>#'+(chart[i][period].indexOf(n)+1)+'</b><small>trên '+chart[i][period].length+' hồ sơ</small></div>').join('')+'</div>'
}
function reading(n){
 const [title,story,audience,...quotes]=notes[n],r=info[n];
 const roster=localHosts(n).map(id=>hostCard(id,n)).join('');
 return '<div class="reading"><nav aria-label="Trong hồ sơ">'+['Chi tiết','Đánh giá','DM dẫn','Xếp hạng'].map((name,i)=>'<button data-do="chapter:'+i+'">'+name+'</button>').join('')+'</nav>'+
 '<section class="chapter"><div><div class="tag">Bối cảnh</div><h2>'+title+'</h2><p>'+story+'</p><h3>Hợp với ai?</h3><p>'+audience+'</p></div><div class="printCopy">'+img(n)+'<dl><dt>Số người</dt><dd>'+r[3]+' người</dd><dt>Thời lượng</dt><dd>'+r[4]+' giờ</dd><dt>Độ tuổi</dt><dd>'+r[7]+'+</dd><dt>Giá mỗi người</dt><dd>Từ '+r[5]+'.000 đ</dd></dl></div></section>'+
 '<section class="chapter"><div><div class="tag">Nhận xét minh họa</div><h2>Đánh giá '+r[1]+'</h2></div><div>'+quotes.map(t=>'<blockquote>“'+t+'”</blockquote>').join('')+'</div></section>'+
 '<section class="chapter"><div><div class="tag">Hồ sơ mẫu</div><h2>DM dẫn '+r[1]+'</h2><p>DM tủ là người chuyên dẫn kịch bản này. Tiệm xác nhận người dẫn theo từng ca.</p></div><div class="hostGrid compact">'+(roster||'<p>Chưa có DM cho hồ sơ này tại cơ sở đã chọn.</p>')+'</div></section>'+
 '<section class="chapter"><div><div class="tag">Dữ liệu minh họa</div><h2>Thứ hạng của '+r[1]+'</h2><button data-do="page:bang-xep-hang">Xem bảng xếp hạng '+ic('arrow')+'</button></div><div class="comparison">'+filters(periodNames,'compare',period)+placement(n)+'</div></section>'+
 '<section class="chapter"><div><h2>Trước khi vào vai</h2><button data-do="guide">Hướng dẫn tân thủ '+ic('arrow')+'</button></div><div><details open><summary>Đi một mình có chơi được không?</summary><p>Bạn có thể tìm kèo đang thiếu người hoặc mở kèo cho '+r[1]+'. Cả bàn cần '+r[3]+' người.</p></details><details><summary>Cần chuẩn bị gì?</summary><p>Dành khoảng '+r[4]+' giờ cho buổi chơi. Nếu ngại diễn, hãy nói với DM trước khi bắt đầu.</p></details></div></section></div>'
}
function showProfile(n){
 const file=$(d,'#file');
 renderFile(n);
 file.dataset.id=n;
 file.innerHTML='<div class="fileHero">'+file.innerHTML+'</div>'+reading(n);
 $(file,'.folder .controls').insertAdjacentHTML('afterbegin','<button data-do="chapter:0" class="readMore">Xem chi tiết '+ic('down')+'</button>');
 $(file,'.folder .primary').remove();
 $(d,'.nav [data-do="booking"]').dataset.do='booking:'+n;
 $(d,'.nav [data-do="matches"]').innerHTML=ic('users')+'Ghép team';
 sync()
}
function profileAction(a,id){
 const n=+filePage.dataset.id;
 if(a==='chapter'){
 all(filePage,'.chapter')[+id].scrollIntoView({block:'start',behavior:motion.matches?'instant':'smooth'})
 }else if(a==='compare'){
 period=+id;rankings();
 $(filePage,'.comparison').innerHTML=filters(periodNames,'compare',period)+placement(n);
 $(filePage,'[data-do="compare:'+period+'"]').focus({preventScroll:true})
 }else return false;
 return true
}
