// Keep guest interactions independent of the Next client bundle stripped by the Worker.
(() => {
  let current,
    step = 0,
    visible = false;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const observer = new IntersectionObserver((entries) => {
    visible = entries.some((e) => e.target === current && e.isIntersecting);
  });
  function mount() {
    const stage = document.querySelector(".stage");
    if (current === stage) return;
    observer.disconnect();
    current = stage;
    step = 0;
    if (!stage) return;
    observer.observe(stage);
    const pause = stage.querySelector("button");
    if (pause) {
      pause.hidden = reduced.matches;
      pause.onclick = () => {
        const stop = stage.dataset.paused !== "true";
        stage.dataset.paused = String(stop);
        pause.setAttribute("aria-label", stop ? "Tiếp tục" : "Tạm dừng");
        pause.textContent = stop ? "▶" : "Ⅱ";
      };
    }
    const shelves = [...stage.querySelectorAll(".shelf")].filter((s) => Number(s.dataset.count) > 0);
    for (const [i, shelf] of shelves.entries()) {
      const label = shelf.querySelector(".shelfLabel");
      const select = () => {
        shelves.forEach((el) => (el.dataset.active = String(el === shelf)));
        step = step - (step % shelves.length) + i;
      };
      label.onpointerenter = (e) => {
        if (e.pointerType === "mouse") select();
      };
      label.onfocus = select;
    }
    stage.onpointermove = (e) => {
      if (reduced.matches) return;
      const rect = stage.getBoundingClientRect();
      stage.style.setProperty("--light", e.clientX - rect.left + "px " + (e.clientY - rect.top) + "px");
    };
  }
  mount();
  new MutationObserver(mount).observe(document.body, { childList: true, subtree: true });
  setInterval(() => {
    if (
      !current ||
      !visible ||
      document.hidden ||
      reduced.matches ||
      current.dataset.paused === "true" ||
      current.querySelector("a:focus,.shelfLabel:hover")
    )
      return;
    const shelves = [...current.querySelectorAll(".shelf")].filter((s) => Number(s.dataset.count) > 0);
    step++;
    for (const [i, shelf] of shelves.entries()) {
      const frame = Math.floor(step / shelves.length) % Number(shelf.dataset.count);
      shelf.dataset.active = String(i === step % shelves.length);
      for (const el of shelf.querySelectorAll("[data-frame],[data-caption]"))
        el.hidden = Number(el.dataset.frame ?? el.dataset.caption) !== frame;
    }
  }, 7000);
  document.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || reduced.matches) return;
    const el = e.target.closest("[data-poster]");
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    el.style.setProperty("--beam", x * 100 + "% " + y * 100 + "%");
    el.style.setProperty("--tiltX", (0.5 - y) * 6 + "deg");
    el.style.setProperty("--tiltY", (x - 0.5) * 7 + "deg");
  }, { passive: true });
  document.addEventListener("change", (e) => {
    if (e.target.matches(".filters select")) {
      const form = e.target.form;
      form.requestSubmit(form.querySelector("button[aria-pressed=true]") || form.querySelector("button"));
    }
  });
})();

(() => {
  function revealOffer() {
    if (scrollY < 160) return;
    const modal = document.querySelector("dialog[data-offer]");
    if (
      !modal ||
      document.hidden ||
      document.querySelector("dialog[open],header details[open],input:focus,textarea:focus,select:focus")
    )
      return;
    window.removeEventListener("scroll", revealOffer);
    if (
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      performance.getEntriesByType("navigation")[0]?.type === "back_forward"
    )
      return;
    try {
      const key = "kbs-offer-" + modal.dataset.offer;
      if (Number(localStorage.getItem(key)) > Date.now()) return;
      localStorage.setItem(key, String(Date.now() + Number(modal.dataset.days) * 86400000));
      modal.showModal();
    } catch {
      /* The inline banner remains available without storage or dialog support. */
    }
  }
  window.addEventListener("scroll", revealOffer, { passive: true });
})();

(() => {
  document.addEventListener("input", event => {
    const field = event.target;
    if (!field.matches('.advisor input[name="phut"]')) return;
    const status = document.querySelector("[data-duration]");
    if (!status) return;
    status.dataset.range ||= status.textContent;
    status.textContent = field.validity.rangeUnderflow
      ? "Cần ít nhất " + field.min + " phút để chơi trọn một kịch bản."
      : status.dataset.range;
  });
  let pending;
  document.addEventListener("click", async event => {
    const link = event.target.closest(".rankControls a, .indexTabs a");
    if (!link || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    const selector = location.pathname === "/bang-xep-hang" ? "main.nightPage" : "#xep-hang";
    const board = link.closest(selector);
    if (!board || link.pathname !== location.pathname || link.origin !== location.origin) return;
    event.preventDefault();
    pending?.abort();
    const controller = pending = new AbortController();
    const nav = link.closest("nav");
    const prev = nav.querySelector('[aria-current="true"],[aria-current="page"]');
    const rect = prev?.getBoundingClientRect();
    board.setAttribute("aria-busy","true");
    try {
      const response = await fetch(link.href, {signal:controller.signal});
      if (!response.ok) throw Error();
      const next = new DOMParser().parseFromString(await response.text(),"text/html").querySelector(selector);
      if (controller.signal.aborted) return;
      if (!next) throw Error();
      const selected = next.querySelectorAll("nav")[[...board.querySelectorAll("nav")].indexOf(nav)]?.querySelector('[aria-current="true"],[aria-current="page"]');
      board.replaceWith(next);
      history.replaceState(history.state,"",link.href);
      selected?.focus({preventScroll:true});
      if (selected && rect && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
        const target = selected.getBoundingClientRect();
        selected.animate([{transform:"translateX("+(rect.x-target.x)+"px)",opacity:.4},{transform:"none",opacity:1}],{duration:240,easing:"ease-out"});
      }
    } catch {
      if (!controller.signal.aborted) location.assign(link.href);
    }
  },true);
})();
