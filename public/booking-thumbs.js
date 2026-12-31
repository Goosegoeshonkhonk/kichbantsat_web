// Progressively enhance the same server-rendered booking form on Next and Workers.
(() => {
  const mounted = new WeakSet();
  let verification;
  function loadVerification() {
    if (window.turnstile) return Promise.resolve(window.turnstile);
    if (!verification)
      verification = new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.onload = () => window.turnstile.ready(() => resolve(window.turnstile));
        script.onerror = reject;
        document.head.append(script);
      });
    return verification;
  }
  function mount() {
    const form = document.querySelector("[data-booking] form");
    if (!form || mounted.has(form)) return;
    if (!form.querySelector("button[type=submit]")) return;
    mounted.add(form);
    const data = JSON.parse(form.dataset.options);
    const { locations, scenarios, scenarioLocationLinks, slots, mode } = data;
    const trial = form.dataset.trial === "true";
    const demoKey = trial ? crypto.randomUUID() : undefined;
    const joining = mode === "join";
    const input = (name) => form.elements.namedItem(name);
    const target = slots.find((s) => s.id === data.defaultSlot);
    const initial = locations.find((l) => l.slug === data.defaultLocation);
    const scenario = scenarios.find((s) => s.slug === data.defaultScenario);
    const city = input("city"),
      branch = input("locationId"),
      story = input("scenarioId"),
      count = input("playerCount"),
      dm = input("dm"),
      time = input("slotId");
    const button = form.querySelector("button[type=submit]");
    const error = form.querySelector("[role=alert]");
    const verify = form.querySelector("[data-verify]");
    const contactChannel=input("contactChannel");
    function updateContact(){
      const [label,type,example]={
        phone:["Số điện thoại","tel","09xx xxx xxx"],
        zalo:["Số Zalo","tel","09xx xxx xxx"],
        messenger:["Link Facebook","text","facebook.com/tenban"],
        email:["Email","email","ban@example.com"]
      }[contactChannel.value];
      form.querySelector("[data-contact-label]").textContent=label;
      const phone=input("phone");
      phone.type=type;phone.placeholder=example;phone.value="";
    }
    contactChannel.onchange=updateContact;
    updateContact();
    const dates = new Intl.DateTimeFormat("vi-VN", {
      weekday: "short",
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Asia/Ho_Chi_Minh",
    });
    if(joining)form.querySelector("[data-fixed]").textContent=[scenario.name,initial.name,dates.format(new Date(target.startAt)),target.waiting+" người chờ xác nhận"].join(" · ");
    let token = "",
      pending = false,
      widget,
      loading = false;
    function fill(select, label, items, value, locked = false) {
      const choices = items.map(([key, text]) => new Option(text, key));
      if (!locked) choices.unshift(new Option(label, ""));
      select.replaceChildren(...choices);
      if (items.some(([key]) => key === value)) select.value = value;
    }
    const finder = form.querySelector("[data-finder]");
    const search = finder?.querySelector("input");
    const normalize = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replaceAll("đ", "d");
    let observer;
    function suggest() {
      if (!finder) return;
      const q = normalize(search.value.trim());
      const result = finder.querySelector("[data-results]");
      const choices = [...story.options].filter(o => o.value).map(o => scenarios.find(s => s.id === o.value));
      const initialImage=result.querySelector('button[aria-pressed=true] img');
      const initialId=initialImage?.parentElement.dataset.id;
      observer?.disconnect();
      observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){const img=entry.target;img.srcset=img.dataset.set||"";img.src=img.dataset.url;observer.unobserve(img)}},{root:result,rootMargin:"0px 72px"});
      choices.sort((a,b)=>Number(b.id===story.value)-Number(a.id===story.value));
      result.replaceChildren();
      const size = Number(finder.querySelector("[data-people]").value);
      const minutes = Number(finder.querySelector("[data-length]").value);
      const [low,high] = finder.querySelector("[data-price]").value.split("-").map(Number);
      for (const s of choices.filter(s => (normalize(s.name).includes(q) ||
          (+q >= s.playersMin && +q <= s.playersMax)) &&
          (!size || (size >= s.playersMin && size <= s.playersMax)) &&
          (!minutes || s.durationMax <= minutes) &&
          (!high || [s.priceDay,s.priceNight].some(price=>price>=low && price<=high)))) {
        const pick = document.createElement("button");
        pick.type = "button";
        const people = s.playersMin === s.playersMax ? s.playersMin : s.playersMin + "–" + s.playersMax;
        const hours = m => (m / 60).toLocaleString("vi-VN", {maximumFractionDigits:2});
        const length = s.durationMin === s.durationMax ? hours(s.durationMax) : hours(s.durationMin) + "–" + hours(s.durationMax);
        const cover = initialId===s.id ? initialImage : document.createElement("img");
        cover.alt="";cover.width=144;cover.height=192;cover.decoding="async";
        const url=s.thumb||s.coverUrl||"/illustrations/archive-mobile.webp";
        const set=url.startsWith("/covers/thumb/") ? url+" 1x, "+url.replace("-144.webp","-288.webp")+" 2x" : "";
        if(s.id===story.value){cover.fetchPriority="high";cover.srcset=set;cover.src=url}
        else{cover.dataset.url=url;cover.dataset.set=set;observer.observe(cover)}
        cover.onerror=()=>{cover.onerror=null;cover.removeAttribute("srcset");cover.src=s.coverUrl||"/illustrations/archive-mobile.webp"};
        const title = document.createElement("strong");
        title.textContent = s.name;
        const meta = document.createElement("small");
        meta.textContent = people + " người · " + length + " giờ";
        const price = document.createElement("span");
        const min = Math.min(s.priceDay, s.priceNight);
        const max = Math.max(s.priceDay,s.priceNight);
        price.textContent = min > 0 ? (min===max ? "" : min.toLocaleString("vi-VN")+"–")+max.toLocaleString("vi-VN")+"đ" : "Hỏi giá";
        pick.append(cover, title, meta, price);
        pick.dataset.id = s.id;
        pick.setAttribute("aria-pressed", String(story.value === s.id));
        pick.onclick = () => {
          story.value = s.id;
          story.dispatchEvent(new Event("change", {bubbles:true}));
        };
        result.append(pick);
      }
      if (!result.childElementCount) result.textContent = "Chưa có bộ phù hợp. Thử tên khác hoặc đổi cơ sở.";
    }
    finder?.addEventListener("change",e=>{
      if(e.target.tagName!=="SELECT") return;
      e.stopPropagation();
      suggest();
    });
    search?.addEventListener("input", suggest);
    search?.addEventListener("keydown", e => { if (e.key === "Enter") e.preventDefault(); });

    function toggle() {
      button.disabled = pending || !time.value || !count.value || (!trial && !token);
    }
    function render(source) {
      const first = !source;
      const changeLocation = first || source === city;
      const changeStory = changeLocation || source === branch;
      const changeCount = changeStory || source === story;
      const changeDm = changeCount || source === count;
      const cities = joining ? [initial.city] : [...new Set(locations.map((l) => l.city))];
      if(first && scenario && !initial) {
        const matches = locations.filter(l=>scenarioLocationLinks.some(link=>link.locationId===l.id && link.scenarioId===scenario.id));
        if(matches.length===1) data.defaultCity=matches[0].city;
      }
      if (first)
        fill(
          city,
          "Chọn thành phố",
          cities.map((c) => [c, c]),
          initial?.city || (scenario && !locations.some(l=>l.city===data.defaultCity && scenarioLocationLinks.some(link=>link.locationId===l.id && link.scenarioId===scenario.id)) ? "" : data.defaultCity),
          joining,
        );
      if (changeLocation)
        fill(
          branch,
          "Chọn cơ sở",
          locations.filter((l) => l.city === city.value && (!joining || l === initial)).map((l) => [l.id, l.name]),
          initial && first ? initial.id : "",
          joining,
        );
      if (changeLocation && !branch.value && branch.options.length === 2) branch.selectedIndex = 1;
      if (changeLocation && !branch.value && city.value && (story.value || scenario?.id)) {
        const matching = locations.filter(l => l.city === city.value && scenarioLocationLinks.some(link =>
          link.locationId === l.id && link.scenarioId === (story.value || scenario?.id)));
        if (matching.length === 1) branch.value = matching[0].id;
      }
      const location = locations.find((l) => l.id === branch.value);
      if (changeStory) {
        const compatible = scenarios.filter(
          (s) =>
            (!joining || s === scenario) &&
            scenarioLocationLinks.some((link) => link.scenarioId === s.id && (branch.value ? link.locationId === branch.value :
              locations.some(l => l.id === link.locationId && (!city.value || l.city === city.value)))),
        );
        fill(
          story,
          "Chọn kịch bản",
          compatible.map((s) => [
            s.id,
            s.name +
              " · " +
              (s.playersMin === s.playersMax ? s.playersMin : s.playersMin + "–" + s.playersMax) +
              " người",
          ]),
          story.value || scenario?.id,
          joining,
        );
        if (finder) {
          if (first) search.value = "";
          suggest();
          const rail = finder.querySelector("[data-results]");
          const selected = rail.querySelector('[aria-pressed="true"]');
          rail.scrollLeft = selected ? selected.offsetLeft : 0;
        }
        for (const key of ["npc", "costume"]) {
          const box = input(key + "Requested");
          box.closest("label").hidden = box.disabled = !location?.[key + "Available"];
          box.checked = false;
        }
      }
      if (source === story && finder) {
        for (const card of finder.querySelectorAll("[data-id]")) {
          card.setAttribute("aria-pressed", String(card.dataset.id === story.value));
          if (card.dataset.id === story.value && document.activeElement === story)
            card.scrollIntoView({ block: "nearest", inline: "nearest" });
        }
      }
      const script = scenarios.find((s) => s.id === story.value);
      if (changeCount) {
        const min = mode ? 1 : script?.playersMin || 1;
        const max =
          Math.min(script?.playersMax || 0, joining ? target.seatsMax : 20) -
          (joining ? target.seatsHeld : mode === "open" ? 1 : 0);
        fill(
          count,
          "Chọn số người",
          Array.from({ length: max - min + 1 }, (_, i) => [String(i + min), i + min + " người"]),
          trial && first && mode === "open" && max >= 2 && new URLSearchParams(window.location.search).get("nguoi") === "2"
            ? "2" : mode || max === min ? String(min) : "",
        );
      }
      const free = (s) => Math.min(s.seatsMax, script.playersMax) - s.seatsHeld;
      const eligible = slots.filter(
        (s) =>
          script &&
          s.locationId === branch.value &&
          (!s.scenarioId || s.scenarioId === script.id) &&
          (Date.parse(s.endAt) - Date.parse(s.startAt)) / 60000 >= script.durationMax &&
          s.isMatch === joining &&
          (!mode || s.acceptsMatch) &&
          (!joining || s === target) &&
          (mode !== "open" || !s.seatsHeld) &&
          s.seatsMax >= script.playersMin &&
          free(s) >= Number(count.value || (mode ? 1 : script.playersMin)) + (mode === "open" ? 1 : 0),
      );
      const available = (s) => s.guides.filter((g) => g.scenarioId === script.id);
      if (changeDm) {
        const guides = new Map(eligible.flatMap(available).map((g) => [g.id, g.alias]));
        const selected = first ? data.defaultDm : source === count ? dm.value : "";
        if (selected && !guides.has(selected)) guides.set(selected, "DM này chưa có ca phù hợp");
        fill(dm, "Tiệm xếp DM", [...guides], selected);
      }
      const valid = eligible.filter((s) => !dm.value || available(s).some((g) => g.id === dm.value));
      if (source !== time)
        fill(
          time,
          !location ? "Chọn cơ sở trước" : !script ? "Chọn kịch bản trước" : valid.length ? "Chọn ca" : "Chưa có ca phù hợp",
          valid.map((s) => [s.id, dates.format(new Date(s.startAt)) + " · còn " + free(s) + " chỗ"]),
          joining || first ? target?.id : "",
        );
      time.disabled = !script || !count.value || !valid.length;
      const quick = form.querySelector("[data-times]");
      if (quick) {
        if (source !== time) {
          quick.replaceChildren();
          if (!time.disabled) for (const item of valid.slice(0, 6)) {
            const pick = document.createElement("button");
            pick.type = "button";
            pick.value = item.id;
            pick.textContent = dates.format(new Date(item.startAt)) + " · " + free(item) + " chỗ";
            pick.onclick = () => {
              time.value = item.id;
              time.dispatchEvent(new Event("change", { bubbles: true }));
            };
            quick.append(pick);
          }
        }
        for (const pick of quick.children) pick.setAttribute("aria-pressed", String(pick.value === time.value));
      }
      const contact = form.querySelector("[data-contact]");
      if (contact) contact.hidden = !time.value;
      if (time.value && verify && !loading) queueMicrotask(verifyBooking);
      form.querySelector("[data-empty]").hidden = !location || !script || valid.length > 0;
      form.querySelector("[data-recap]").textContent =
        time.value && count.value
          ? [
              script.name,
              location.name,
              count.selectedOptions[0].text,
              dm.selectedOptions[0].text,
              time.selectedOptions[0].text,
            ].join(" · ")
          : "";
      toggle();
    }
    render();
    if (trial) {
      try {
        const href = sessionStorage.getItem("demo-receipt");
        if (href && /^\/dat-cho\/KBS-[A-Z0-9]{8}\?t=[\w-]{43}$/.test(href)) {
          const link = document.createElement("a");
          link.className = "redLink";
          link.href = href;
          link.textContent = "Xem phiếu thử gần nhất →";
          form.prepend(link);
        }
      } catch {}
    }
    form.addEventListener("change", (e) => {
      if (e.target.tagName === "SELECT" && e.target!==contactChannel) render(e.target);
    });
    async function verifyBooking() {
      if (!verify || loading) return;
      loading = true;
      try {
        const api = await loadVerification();
        if (!form.isConnected) return;
        widget = api.render(verify, {
          sitekey: verify.dataset.verify,
          action: "booking",
          size: "flexible",
          callback: (value) => {
            token = value;
            error.textContent = "";
            toggle();
          },
          "expired-callback": () => {
            token = "";
            toggle();
            api.reset(widget);
          },
          "error-callback": () => {
            token = "";
            toggle();
            error.textContent = "Chưa xác minh được. Hãy tải lại trang để thử lại.";
          },
        });
      } catch {
        error.textContent = "Không tải được phần xác minh. Hãy tải lại trang.";
      }
    }
    if (verify) {

      const observer = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting) {
          observer.disconnect();
          verifyBooking();
        }
      });
      observer.observe(verify);
    }
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (button.disabled || !time.value || !count.value) return;
      pending = true;
      toggle();
      error.textContent = "Đang giữ chỗ…";
      const body = new FormData(form);
      if (trial) body.set("demoKey",demoKey);
      else body.set("cf-turnstile-response", token);
      try {
        const response = await fetch(form.action, { method: "POST", body, headers: { "X-KBS-Form": "booking" } });
        const { success, error: message } = await response.json();
        if (!success) {
          error.textContent = message || "Kiểm tra lại thông tin và thử lại.";
          return;
        }
        const result = form.nextElementSibling;
        const selected = slots.find(s=>s.id===time.value);
        const title = scenarios.find(s=>s.id===story.value)?.name || "Kịch bản sát";
        const when = selected ? dates.format(new Date(selected.startAt)) : time.selectedOptions[0].text;
        const where = [branch.selectedOptions[0].text, city.value].join(" · ");
        const state = trial ? "Bản thử · Không giữ chỗ thật" : "Yêu cầu đang chờ xác nhận";
        const invitation = ["X KỊCH BẢN SÁT · THƯ MỜI",title,when,where,success.code,state].join("\n");
        for (const [key,value] of Object.entries({title,when,where,code:success.code}))
          result.querySelector("[data-"+key+"]").textContent=value;
        const notice = result.querySelector("[data-notice]");
        const copy = async text=>{
          try {await navigator.clipboard.writeText(text);notice.textContent="Đã sao chép."}
          catch {notice.textContent="Chọn mã bên trên để sao chép thủ công."}
        };
        result.querySelector("[data-copy]").onclick=()=>copy(success.code);
        result.querySelector("[data-share]").onclick=async()=>{
          if(!navigator.share) return copy(invitation);
          try {await navigator.share({text:invitation})}
          catch(e){if(e.name!=="AbortError") await copy(invitation)}
        };
        result.querySelector("[data-save]").onclick=()=>{
          const canvas=document.createElement("canvas");
          canvas.width=1080;canvas.height=1320;
          const ctx=canvas.getContext("2d");
          ctx.fillStyle="#f6ead2";ctx.fillRect(0,0,1080,1320);
          ctx.strokeStyle="#8e3928";ctx.lineWidth=4;ctx.strokeRect(40,40,1000,1240);
          ctx.textAlign="center";
          invitation.split("\n").forEach((line,i)=>{
            ctx.fillStyle=i===4||i===0?"#962a23":"#251912";
            ctx.font=["bold 40px Arial","bold 70px Arial","48px Arial","44px Arial","bold 92px monospace","36px Arial"][i];
            ctx.fillText(line,540,[200,420,600,690,980,1110][i],930);
          });
          const a=document.createElement("a");a.href=canvas.toDataURL();a.download=success.code+".png";a.click();
        };
        result.querySelector("[data-receipt]").href =
          "/dat-cho/" + success.code + "?t=" + encodeURIComponent(success.token);
        if (success.messengerUrl) {
          const messenger = result.querySelector("[data-messenger]");
          messenger.href = success.messengerUrl;
          messenger.hidden = false;
        }
        if (trial) {
          try { sessionStorage.setItem("demo-receipt", result.querySelector("[data-receipt]").getAttribute("href")); } catch {}
        }
        form.hidden = true;
        result.hidden = false;
        result.focus();
      } catch {
        error.textContent = "Chưa nhận được phản hồi. Liên hệ tiệm để kiểm tra trước khi gửi lại.";
      } finally {
        pending = false;
        token = "";
        toggle();
        if (!form.hidden && widget !== undefined) window.turnstile.reset(widget);
      }
    });
  }
  // Navigation between two preselected bookings may reuse the parent layout.
  const check = () => requestAnimationFrame(mount);
  check();
  new MutationObserver(check).observe(document.body, { childList: true, subtree: true });
})();
