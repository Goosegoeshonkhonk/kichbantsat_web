"use client";
import { useState } from "react";
import { presets, readEffect } from "@/contracts/effect";
import { Scene } from "@/ui/Scene";
export function EffectField({slug, coverUrl, initial}:{slug:string;coverUrl:string|null;initial:string}) {
  const [value,set] = useState(initial);
  const [error,fail] = useState("");
  return <fieldset style={{gridColumn:"1/-1",minWidth:0}}>
    <legend>Ảnh sân khấu và hiệu ứng</legend>
    <div style={{position:"relative",aspectRatio:"16/9",maxWidth:760,overflow:"hidden"}}>
      <Scene card={{slug, coverUrl, name:"", sceneEffect:value}} animated />
    </div>
    <div style={{display:"flex",flexWrap:"wrap",gap:10,marginBlock:14}}>
      {(["rain","petals","leaves","snow","fireworks","none"] as const).map((key,i)=>
        <button key={key} aria-pressed={readEffect(value)?.kind===key} type="button" style={{padding:12,cursor:"pointer",color:"#fff",border:"1px solid #777",borderRadius:6,background:readEffect(value)?.kind===key?"#a9372a":"#23252c"}} onClick={()=>{set(JSON.stringify(presets[key]));fail("")}}>
          {["Mưa","Cánh hoa","Lá bay","Tuyết","Pháo hoa","Tắt"][i]}</button>)}
    </div>
    <input type="hidden" name="sceneEffect" value={value}/>
    <label>Nhập hiệu ứng JSON <input type="file" accept=".json,application/json" onChange={async e=>{
      const file=e.target.files?.[0]; if(!file)return;
      e.target.value="";
      const fx=file.size<=2048 && readEffect((await file.text().catch(()=>"")).trim());
      if(!fx){fail("File không đúng mẫu hoặc quá 2 KB. Hiệu ứng trước vẫn được giữ.");return;}
      set(JSON.stringify(fx));fail("");
    }}/></label>
    <p role="status">{error || (value ? "Đã cập nhật bản xem thử. Lưu nháp rồi đăng thay đổi." : "Đang dùng hiệu ứng mặc định.")}</p>
    <details><summary>Hướng dẫn tạo bằng AI</summary>
      <p>Thay mô tả cảnh trong mẫu dưới đây, gửi cho AI rồi lưu kết quả thành hieu-ung.json.</p>
      <p>Hãy tạo một file JSON cho cảnh đồng hồ đỏ và lá rơi. Chỉ trả về đối tượng JSON với đúng 4 trường như mẫu. kind chọn rain, petals, leaves, snow, fireworks hoặc none. color là mã màu HEX 6 chữ số. count từ 1 đến 40 hạt, seconds từ 1 đến 18 giây cho mỗi lượt rơi. Không thêm mã thực thi.</p>
      <code>{JSON.stringify(presets.leaves)}</code>
    </details>
  </fieldset>
}
