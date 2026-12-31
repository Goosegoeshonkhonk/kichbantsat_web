if (document.currentScript?.src.includes("v=menu35")) { const enhanced=document.createElement("script"); enhanced.src="/booking-menu35.js"; document.head.append(enhanced); } else {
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
    const dates = new Intl.DateTimeFormat("vi-VN", {
      weekday: "short",
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Asia/Ho_Chi_Minh",
    });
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
      if (first)
        fill(
          city,
          "Chọn thành phố",
          cities.map((c) => [c, c]),
          initial?.city || data.defaultCity,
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
      const location = locations.find((l) => l.id === branch.value);
      if (changeStory) {
        const compatible = scenarios.filter(
          (s) =>
            (!joining || s === scenario) &&
            scenarioLocationLinks.some((link) => link.scenarioId === s.id && link.locationId === branch.value),
        );
        fill(
          story,
          "Chọn hồ sơ",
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
        for (const key of ["npc", "costume"]) {
          const box = input(key + "Requested");
          box.closest("label").hidden = box.disabled = !location?.[key + "Available"];
          box.checked = false;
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
          valid.length ? "Chọn ca" : "Chưa có ca phù hợp",
          valid.map((s) => [s.id, dates.format(new Date(s.startAt)) + " · còn " + free(s) + " chỗ"]),
          joining || first ? target?.id : "",
        );
      time.disabled = !script || !count.value;
      form.querySelector("[data-empty]").hidden = !script || valid.length > 0;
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
      if (e.target.tagName === "SELECT") render(e.target);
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
      form.addEventListener("focusin", verifyBooking, { once: true });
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
        result.querySelector("h2 span").textContent = success.code;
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

}
