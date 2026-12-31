"use client";

import { useEffect, useState } from "react";
import styles from "@/ui/ops.module.css";

export function PortalStatus() {
  const [offline,setOffline] = useState(false);
  useEffect(()=>{
    let hidden = document.hidden;
    const sync = () => {
      setOffline(!navigator.onLine);
      if (navigator.onLine && hidden && !document.hidden) {
        hidden = false;
        // Refresh the whole protected response, including the staff role and any revoked session.
        if (location.pathname === "/nhan-vien") location.reload();
      }
    };
    const visibility = () => { if (document.hidden) hidden=true; else sync(); };
    const back = (event: PageTransitionEvent) => { if(event.persisted){ hidden=true; sync(); } };
    const submit = (event: SubmitEvent) => {
      if (!navigator.onLine) {event.preventDefault();event.stopImmediatePropagation();setOffline(true);}
    };
    const disconnected = () => {hidden=true;setOffline(true);};
    sync();
    document.addEventListener("submit",submit,true);
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("pageshow",back);
    window.addEventListener("offline",disconnected);
    window.addEventListener("online",sync);
    return ()=>{
      document.removeEventListener("submit",submit,true);
      document.removeEventListener("visibilitychange",visibility);
      window.removeEventListener("pageshow",back);
      window.removeEventListener("offline",disconnected);
      window.removeEventListener("online",sync);
    };
  },[]);
  return offline ? <div className={styles.offline} role="alert">Mất kết nối. Các thay đổi chưa được gửi. Kết nối lại để cập nhật ca.</div> : null;
}

type InstallEvent = Event & {prompt:()=>Promise<void>};
export function InstallStaffApp(){
  const [install,setInstall]=useState<InstallEvent>();
  const [installed,setInstalled]=useState(false);
  useEffect(()=>{
    const ready=(e:Event)=>{e.preventDefault();setInstall(e as InstallEvent);};
    const done=()=>setInstalled(true);
    if(matchMedia("(display-mode: standalone)").matches) done();
    window.addEventListener("beforeinstallprompt",ready);
    window.addEventListener("appinstalled",done);
    return ()=>{window.removeEventListener("beforeinstallprompt",ready);window.removeEventListener("appinstalled",done);};
  },[]);
  if(installed) return null;
  return <details className={styles.install}>
    <summary>Ghim “Ca của tôi” lên điện thoại</summary>
    {install && <button className={styles.button} onClick={async()=>{await install.prompt();setInstall(undefined);}}>Cài ứng dụng</button>}
    <p><b>iPhone</b> · Trong Safari, chọn Chia sẻ → Thêm vào Màn hình chính.</p>
    <p><b>Android</b> · Trong Chrome, chọn ⋮ → Thêm vào màn hình chính → Cài đặt.</p>
    <p>Mở biểu tượng X khi có mạng. Đăng nhập bằng tài khoản do admin cấp.</p>
  </details>
}
