/* Prototype-only staff/admin access and account provisioning. This is not production authentication. */
(()=>{
  const KEY='kbs-prototype-accounts-v1', SESSION='kbs-prototype-session-v1';
  const safeRead=(key,fallback)=>{try{const v=JSON.parse(localStorage.getItem(key));return v??fallback}catch{return fallback}};
  let accounts=safeRead(KEY,null);
  if(!Array.isArray(accounts)){
    accounts=[{id:'root-admin',name:'Admin chủ quán',username:'admin',password:'Kbs@2026',role:'admin',active:true,bootstrap:true}];
    localStorage.setItem(KEY,JSON.stringify(accounts));
  }
  let session=safeRead(SESSION,null),pendingSide=null,pendingView=null;
  if(session&&!accounts.some(a=>a.id===session.id&&a.role===session.role&&a.active!==false))session=null;
  const css=`
  #portal-auth{position:fixed;inset:0;z-index:10050;display:grid;place-items:center;padding:20px;background:rgba(5,8,13,.82);backdrop-filter:blur(9px)}
  #portal-auth[hidden]{display:none} .pa-card{width:min(100%,460px);padding:clamp(22px,5vw,38px);border:1px solid #37404d;border-radius:12px;background:#111720;color:#e9e6df;box-shadow:0 24px 90px #0009}
  .pa-kicker{margin:0 0 10px;color:#9fb7ca;font:600 11px/1.3 var(--ui,Arial);letter-spacing:.14em;text-transform:uppercase}.pa-card h1{margin:0;font:600 clamp(27px,6vw,36px)/1.08 var(--display,var(--body,Arial));letter-spacing:-.025em}.pa-copy{margin:12px 0 23px;color:#aeb5be;font:400 14px/1.55 var(--body,Arial)}
  .pa-fields{display:grid;gap:14px}.pa-field{display:grid;gap:7px;color:#cdd1d6;font:500 13px var(--ui,Arial)}.pa-field input{width:100%;min-height:46px;padding:0 12px;border:1px solid #38414d;border-radius:6px;background:#0b1017;color:#f4f1ea;font:500 15px var(--body,Arial)}.pa-field input:focus{outline:2px solid #88a6bc;outline-offset:2px}.pa-error{min-height:18px;margin:0;color:#f3a092;font:500 13px/1.4 var(--body,Arial)}
  .pa-actions{display:flex;gap:9px;justify-content:flex-end;flex-wrap:wrap;margin-top:14px}.pa-actions button,.pa-session button,.pa-account-actions button{min-height:40px;padding:0 14px;border:1px solid #46515f;border-radius:6px;background:#19222d;color:#e9e6df;font:600 13px var(--ui,Arial);cursor:pointer}.pa-actions .pa-primary{border-color:#b66f61;background:#b66f61;color:#fff}.pa-actions button:hover,.pa-session button:hover,.pa-account-actions button:hover{filter:brightness(1.12)}
  .pa-demo{margin:17px 0 0;padding:10px 12px;border-left:2px solid #7f9caf;background:#18212b;color:#bfc9d1;font:400 12.5px/1.5 var(--body,Arial)}.pa-session{position:fixed;right:14px;bottom:14px;z-index:9000;display:flex;align-items:center;gap:10px;padding:8px 9px 8px 13px;border:1px solid #3b4653;border-radius:999px;background:#101720ed;color:#dfe4e8;box-shadow:0 8px 28px #0005;font:500 12px var(--ui,Arial)}.pa-session[hidden]{display:none}.pa-session span{max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pa-session button{min-height:32px;padding:0 10px;border-radius:999px}
  #auth-accounts{margin-top:22px}.pa-account{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:12px;align-items:center;padding:13px 0;border-top:1px solid #2a2f3a}.pa-account b{display:block;color:#e6e8ee;font:600 14px var(--body,Arial)}.pa-account small{display:block;margin-top:4px;color:#9aa0ac;font:400 12.5px/1.4 var(--body,Arial)}.pa-account-actions{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:6px}.pa-account-actions button{min-height:34px;padding:0 10px;font-size:12px}.pa-account-actions .pa-lock{color:#f3a092}
  @media(max-width:560px){#portal-auth{padding:12px}.pa-card{padding:23px 19px}.pa-account{grid-template-columns:1fr}.pa-account-actions{justify-content:flex-start}.pa-session{right:9px;bottom:9px}}
  `;
  document.head.insertAdjacentHTML('beforeend',`<style>${css}</style>`);
  document.body.insertAdjacentHTML('beforeend',`<section id="portal-auth" hidden aria-modal="true" role="dialog" aria-labelledby="pa-title"><div class="pa-card"><p class="pa-kicker">Kịch bản sát · cổng nội bộ</p><h1 id="pa-title">Đăng nhập</h1><p class="pa-copy" id="pa-copy">Dùng tài khoản do admin cấp để vào khu vực nội bộ.</p><form id="pa-form" class="pa-fields"><label class="pa-field">Tên đăng nhập<input id="pa-username" name="username" autocomplete="username" required></label><label class="pa-field">Mật khẩu<input id="pa-password" name="password" type="password" autocomplete="current-password" required></label><p class="pa-error" id="pa-error" aria-live="polite"></p><div class="pa-actions"><button type="button" onclick="portalAuthCancel()">Quay lại</button><button class="pa-primary" type="submit">Đăng nhập</button></div></form><p class="pa-demo" id="pa-demo">Tài khoản admin mẫu của prototype: <b>admin</b> / <b>Kbs@2026</b>. Hãy đổi mật khẩu sau khi đăng nhập.</p></div></section><div class="pa-session" id="pa-session" hidden><span id="pa-session-label"></span><button type="button" onclick="portalAuthChangePassword()">Đổi mật khẩu</button><button type="button" onclick="portalAuthLogout()">Đăng xuất</button></div>`);

  const authBox=()=>document.getElementById('portal-auth');
  const persist=()=>localStorage.setItem(KEY,JSON.stringify(accounts));
  const setSession=value=>{session=value;session?sessionStorage.setItem(SESSION,JSON.stringify(session)):sessionStorage.removeItem(SESSION);syncSessionBadge()};
  function syncSessionBadge(){const badge=document.getElementById('pa-session');if(!badge)return;badge.hidden=!session;document.getElementById('pa-session-label').textContent=session?`${session.name} · ${session.role==='admin'?'Admin':'Nhân viên'}`:''}
  function showGate(side,view){pendingSide=side;pendingView=view||null;const box=authBox();box.hidden=false;document.getElementById('pa-error').textContent='';document.getElementById('pa-copy').textContent=`Đăng nhập bằng tài khoản ${side==='admin'?'admin':'nhân viên'} do admin cấp.`;document.getElementById('pa-demo').hidden=!(side==='admin'&&accounts.some(a=>a.bootstrap));setTimeout(()=>document.getElementById('pa-username').focus(),30)}
  function hideGate(){authBox().hidden=true}
  function activate(side,view){hideGate();S.side=side;const baseSetSide=window.__kbsBaseSetSide;if(baseSetSide)baseSetSide(side,true);if(session){const sub=document.getElementById('s-sub');if(sub)sub.textContent=`Cơ sở Quận 1 · ${session.name} · ${side==='admin'?'Admin':'nhân viên'}`}
    if(view&&typeof go==='function')go(view);else if(typeof go==='function')go(side==='admin'?'today':'myshifts');
  }
  window.portalAuthCancel=()=>{hideGate();pendingSide=null;pendingView=null;if(typeof window.__kbsBaseSetSide==='function')window.__kbsBaseSetSide('cust',true);if(typeof go==='function')go('home')};
  window.portalAuthLogout=()=>{setSession(null);pendingSide=null;pendingView=null;if(typeof window.__kbsBaseSetSide==='function')window.__kbsBaseSetSide('cust',true);if(typeof go==='function')go('home');toast('Đã đăng xuất')};
  window.portalAuthChangePassword=()=>{
    if(!session)return;
    modal('Đổi mật khẩu',`<div class="ufield"><label for="pa-new-password">Mật khẩu mới</label><div class="in"><input id="pa-new-password" type="password" minlength="8" autocomplete="new-password"></div><span class="help">Tối thiểu 8 ký tự.</span></div>`,`<button class="ubtn" onclick="closeModal()">Huỷ</button><button class="ubtn primary" onclick="portalAuthSaveOwnPassword()">Lưu mật khẩu</button>`)
  };
  window.portalAuthSaveOwnPassword=()=>{const p=document.getElementById('pa-new-password').value;if(p.length<8){toast('Mật khẩu cần ít nhất 8 ký tự.');return}const a=accounts.find(x=>x.id===session.id);if(a){a.password=p;persist();closeModal();toast('Đã đổi mật khẩu')}};
  document.getElementById('pa-form').addEventListener('submit',e=>{e.preventDefault();const username=document.getElementById('pa-username').value.trim().toLowerCase(),password=document.getElementById('pa-password').value;const a=accounts.find(x=>x.username.toLowerCase()===username&&x.password===password&&x.active!==false);
    if(!a){document.getElementById('pa-error').textContent='Tên đăng nhập hoặc mật khẩu chưa đúng, hoặc tài khoản đã bị khoá.';return}
    if(a.role!==pendingSide){document.getElementById('pa-error').textContent=`Tài khoản này thuộc ${a.role==='admin'?'Admin':'Nhân viên'}. Hãy chọn đúng khu vực ở thanh trên.`;return}
    setSession({id:a.id,name:a.name,username:a.username,role:a.role});activate(a.role,pendingView);pendingSide=null;pendingView=null;document.getElementById('pa-password').value='';
  });

  const originalSetSide=setSide;window.__kbsBaseSetSide=originalSetSide;
  window.setSide=function(side,noGo){
    if(side==='cust'){originalSetSide(side,noGo);return}
    if(session&&session.role===side){originalSetSide(side,noGo);syncSessionBadge();return}
    pendingView=side==='admin'?'today':'myshifts';showGate(side,pendingView);originalSetSide('cust',true);
  };
  const originalApplyRoute=window.applyRoute;
  if(typeof originalApplyRoute==='function')window.applyRoute=function(){const parts=location.hash.replace(/^#\/?/,'').split('/').filter(Boolean);if(parts[0]==='admin'||parts[0]==='nhan-vien'){const side=parts[0]==='admin'?'admin':'staff',view=parts[1]||(side==='admin'?'today':'myshifts');if(session&&session.role===side){originalApplyRoute();return}showGate(side,view);originalSetSide('cust',true);return}originalApplyRoute()};

  const originalOpenStaff=openStaff;
  window.openStaff=function(){
    if(!session||session.role!=='admin'){toast('Chỉ admin mới được tạo tài khoản.');return}
    modal('Tạo tài khoản nhân sự',`<div class="row"><div class="ufield"><label for="st-n">Tên nhân sự</label><div class="in"><input id="st-n" autocomplete="off"></div></div><div class="ufield"><label for="st-r">Vai trò</label><div class="in"><select id="st-r"><option value="Người dẫn">Người dẫn</option><option value="Trực page">Trực page</option><option value="Admin">Admin</option></select></div></div></div><div class="row"><div class="ufield"><label for="st-user">Username</label><div class="in"><input id="st-user" autocomplete="off" autocapitalize="none"></div></div><div class="ufield"><label for="st-pass">Mật khẩu ban đầu</label><div class="in"><input id="st-pass" type="password" autocomplete="new-password"></div></div></div><div class="row"><div class="ufield"><label for="st-p">Điện thoại</label><div class="in"><input id="st-p" inputmode="tel"></div></div><div class="ufield"><label for="st-t">Telegram / Messenger</label><div class="in"><input id="st-t" placeholder="@ten"></div></div></div><div class="ufield"><label>Dẫn được kịch bản</label><div class="row" id="st-runs">${Object.values(SCN).map(c=>`<label class="row" style="gap:6px;cursor:pointer"><input type="checkbox" value="${c.id}" style="width:18px;height:18px"><span style="font-size:13px">${c.name}</span></label>`).join('')}</div></div><div class="ufield"><label for="st-rate">Đơn giá ca trực (chỉ Trực page)</label><div class="in"><input id="st-rate" inputmode="numeric" placeholder="180000"></div><span class="help">Admin cấp username và mật khẩu ban đầu cho nhân sự.</span></div>`,
      `<button class="ubtn" onclick="closeModal()">Huỷ</button><button class="ubtn primary" onclick="portalAuthCreateStaff()">Tạo tài khoản</button>`)
  };
  window.portalAuthCreateStaff=()=>{
    if(!session||session.role!=='admin'){toast('Chỉ admin mới được tạo tài khoản.');return}
    const name=document.getElementById('st-n').value.trim(),roleLabel=document.getElementById('st-r').value,username=document.getElementById('st-user').value.trim().toLowerCase(),password=document.getElementById('st-pass').value;
    if(!name||!username||!password){toast('Nhập tên, username và mật khẩu.');return}
    if(!/^[a-z0-9._-]{3,32}$/.test(username)){toast('Username cần 3–32 ký tự: chữ thường, số, dấu chấm, gạch dưới hoặc gạch ngang.');return}
    if(password.length<8){toast('Mật khẩu cần ít nhất 8 ký tự.');return}
    if(accounts.some(a=>a.username.toLowerCase()===username)){toast('Username này đã được sử dụng.');return}
    const role=roleLabel==='Admin'?'admin':'staff',runs=[...document.querySelectorAll('#st-runs input:checked')].map(i=>i.value);
    accounts.push({id:'acct-'+Date.now(),name,username,password,role,active:true,createdBy:session.username});persist();
    STAFF_LIST.push({name,role:roleLabel,phone:document.getElementById('st-p').value,tg:document.getElementById('st-t').value,rate:+document.getElementById('st-rate').value||0});
    if(roleLabel==='Người dẫn'){GMS.push(name);GMD[name]={bio:'',runs}}
    closeModal();toast(`Đã tạo tài khoản ${username}`);render()
  };
  const originalRenderStaff=renderStaff;
  window.renderStaff=function(){originalRenderStaff();let panel=document.getElementById('auth-accounts');if(!panel){panel=document.createElement('section');panel.id='auth-accounts';document.querySelector('#v-staff .panel').append(panel)}
    panel.innerHTML=`<div class="hd" style="padding-left:0;padding-right:0"><div><h2>Tài khoản đăng nhập</h2><div class="d">Admin cấp username và mật khẩu ban đầu; nhân sự có thể đổi mật khẩu sau khi đăng nhập.</div></div><span class="pill">${accounts.length} tài khoản</span></div>${accounts.map(a=>`<div class="pa-account"><div><b>${a.name} <span class="pill ${a.role==='admin'?'info':'ok'}">${a.role==='admin'?'Admin':'Nhân viên'}</span></b><small>@${a.username} · ${a.active===false?'Đã khoá':'Đang hoạt động'}${a.bootstrap?' · tài khoản mẫu':''}</small></div><div class="pa-account-actions"><button onclick="portalAuthResetPassword('${a.id}')">Đặt mật khẩu</button><button class="pa-lock" onclick="portalAuthToggleAccount('${a.id}')">${a.active===false?'Mở khoá':'Khoá'}</button></div></div>`).join('')}`;
  };
  window.portalAuthResetPassword=id=>{if(!session||session.role!=='admin')return;const a=accounts.find(x=>x.id===id);if(!a)return;modal(`Đặt mật khẩu · ${a.name}`,`<div class="ufield"><label for="pa-reset-password">Mật khẩu mới</label><div class="in"><input id="pa-reset-password" type="password" autocomplete="new-password"></div><span class="help">Tối thiểu 8 ký tự. Hãy gửi mật khẩu ban đầu cho đúng nhân sự.</span></div>`,`<button class="ubtn" onclick="closeModal()">Huỷ</button><button class="ubtn primary" onclick="portalAuthConfirmReset('${id}')">Lưu</button>`)};
  window.portalAuthConfirmReset=id=>{const p=document.getElementById('pa-reset-password').value;if(p.length<8){toast('Mật khẩu cần ít nhất 8 ký tự.');return}const a=accounts.find(x=>x.id===id);if(a){a.password=p;persist();closeModal();toast('Đã đặt lại mật khẩu')}};
  window.portalAuthToggleAccount=id=>{if(!session||session.role!=='admin')return;const a=accounts.find(x=>x.id===id);if(!a)return;if(a.id===session.id){toast('Không thể khoá tài khoản đang đăng nhập.');return}if(a.role==='admin'&&a.active!==false&&accounts.filter(x=>x.role==='admin'&&x.active!==false).length<=1){toast('Cần giữ ít nhất một admin đang hoạt động.');return}a.active=a.active===false;persist();renderStaff();toast(a.active?'Đã mở khoá tài khoản':'Đã khoá tài khoản')};

  // A deep link to an internal area always lands on the matching sign-in screen first.
  syncSessionBadge();
  const parts=location.hash.replace(/^#\/?/,'').split('/').filter(Boolean);
  if(parts[0]==='admin'||parts[0]==='nhan-vien'){
    const side=parts[0]==='admin'?'admin':'staff',view=parts[1]||(side==='admin'?'today':'myshifts');
    if(!session||session.role!==side){showGate(side,view);originalSetSide('cust',true)}
  }
})();
