/* ==========================================================================
   mt.js — 화면 움직임 · 동작 (바닐라 JS · 라이브러리 없음) · 스타일가이드 · 화면명세서 · 관리자 웹 공용
   - 화면 부품은 HTML 의 data-mt-* 속성만 붙이면 동작한다. 클릭 · 키보드는 document 한 곳에서 받음(위임)
   - React 화면은 상태를 React 가 그리므로, 여기서는 눈에 보이는 반응(토스트 · 확인 창 · 버튼 로딩)만 쓴다
   - 움직임 줄이기(prefers-reduced-motion) 설정이면 기다리지 않고 바로 닫는다
   - 알림 이벤트 : mt:tab · mt:open · mt:close (detail 에 값)
   ========================================================================== */
(function () {
  "use strict";
  const MT = (window.MT = window.MT || {});
  const doc = document;
  const $ = (s, r = doc) => r.querySelector(s);
  const $$ = (s, r = doc) => Array.from(r.querySelectorAll(s));
  const reduce = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches || doc.documentElement.classList.contains("mt-reduce");
  const ms = (name, fallback) => {
    const v = getComputedStyle(doc.documentElement).getPropertyValue(name).trim();
    if (!v) return fallback;
    return v.endsWith("ms") ? parseFloat(v) : parseFloat(v) * 1000;
  };
  const emit = (el, type, detail) => el.dispatchEvent(new CustomEvent(type, { bubbles: true, detail }));
  const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
  doc.documentElement.classList.add("mt-js");

  /* ───────── 토스트 : MT.toast("문구", { type:"ok"|"error", duration:2400 }) ───────── */
  MT.toast = function (text, o = {}) {
    let box = $(":scope > .mt-toasts", doc.body);
    if (!box) {
      box = doc.createElement("div");
      box.className = "mt-toasts";
      box.setAttribute("role", "status");
      box.setAttribute("aria-live", "polite");
      doc.body.appendChild(box);
    }
    const t = doc.createElement("div");
    t.className = "mt-toast" + (o.type === "error" ? " mt-toast--error" : "");
    t.textContent = text;
    while (box.children.length >= 2) box.firstElementChild.remove();   // 한 번에 2개까지
    box.appendChild(t);
    const out = () => { t.classList.add("is-out"); setTimeout(() => t.remove(), reduce() ? 0 : ms("--mt-dur-base", 220)); };
    setTimeout(out, o.duration || 2400);
    return t;
  };

  /* ───────── 겹침 층 열기 · 닫기 (팝업) — 초점 가두기 · Esc · 초점 되돌림 ───────── */
  const stack = [];
  MT.open = function (target, opener) {
    const layer = typeof target === "string" ? $(target) : target;
    if (!layer || !layer.hidden) return layer;
    layer.hidden = false;
    layer._opener = opener || doc.activeElement;
    stack.push(layer);
    const first = $("[data-mt-autofocus]", layer) || $(FOCUSABLE, layer);
    setTimeout(() => (first || layer).focus({ preventScroll: true }), 30);
    emit(layer, "mt:open");
    return layer;
  };
  MT.close = function (target) {
    const layer = typeof target === "string" ? $(target) : target || stack[stack.length - 1];
    if (!layer || layer.hidden) return;
    const i = stack.indexOf(layer);
    if (i > -1) stack.splice(i, 1);
    layer.hidden = true;
    if (layer._opener && layer._opener.focus) layer._opener.focus({ preventScroll: true });
    emit(layer, "mt:close");
  };

  /* ───────── 확인 창 : MT.confirm({ title, desc, ok:"정지", cancel:"취소", danger:true }).then(yes => …) ───────── */
  MT.confirm = function (o = {}) {
    return new Promise((resolve) => {
      const back = doc.createElement("div");
      back.className = "mt-modal-back";
      back.hidden = true;
      back.innerHTML = `<div class="mt-modal mt-card" role="dialog" aria-modal="true"><h3></h3><p class="mt-modal__desc"></p>
        <div class="mt-modal__foot"><button type="button" class="mt-btn" data-v="0"></button><button type="button" class="mt-btn ${o.danger ? "mt-btn--danger" : "mt-btn--primary"}" data-v="1" data-mt-autofocus></button></div></div>`;
      $("h3", back).textContent = o.title || "진행할까요?";
      $(".mt-modal__desc", back).textContent = o.desc || "";
      $('[data-v="0"]', back).textContent = o.cancel || "취소";
      $('[data-v="1"]', back).textContent = o.ok || "확인";
      doc.body.appendChild(back);
      const done = (v) => { MT.close(back); back.remove(); resolve(v); };
      back.addEventListener("click", (e) => { const b = e.target.closest("[data-v]"); if (b) done(b.dataset.v === "1"); else if (e.target === back) done(false); });
      back.addEventListener("mt:esc", () => done(false));
      MT.open(back);
    });
  };

  /* ───────── 버튼 로딩 : MT.busy(btn, true|false) — 두 번 누르기 막기 ───────── */
  MT.busy = function (btn, on) { btn.classList.toggle("is-loading", on); btn.setAttribute("aria-busy", on ? "true" : "false"); btn.disabled = on; };

  /* ───────── 탭 : <div class="mt-tabs" data-mt-tabs><button data-mt-tab="a" class="is-on">…</button></div> ───────── */
  function tabPick(tab) {
    const box = tab.closest("[data-mt-tabs]");
    $$("[data-mt-tab]", box).forEach((b) => { const on = b === tab; b.classList.toggle("is-on", on); b.setAttribute("aria-selected", on ? "true" : "false"); });
    emit(box, "mt:tab", { value: tab.dataset.mtTab });
  }
  MT.tab = tabPick;

  /* ───────── 처음 설정 : MT.init(범위) — 지금은 탭 aria 만 ───────── */
  MT.init = function (root = doc) {
    $$("[data-mt-tabs]", root).forEach((box) => { box.setAttribute("role", "tablist"); $$("[data-mt-tab]", box).forEach((b) => { b.setAttribute("role", "tab"); b.setAttribute("aria-selected", b.classList.contains("is-on") ? "true" : "false"); }); });
  };

  /* ───────── 이벤트 (위임) ───────── */
  doc.addEventListener("click", (e) => {
    const tab = e.target.closest("[data-mt-tab]");
    if (tab) return tabPick(tab);
    const op = e.target.closest("[data-mt-open]");
    if (op) { e.preventDefault(); return MT.open(op.dataset.mtOpen, op); }
    const cl = e.target.closest("[data-mt-close]");
    if (cl) { e.preventDefault(); return MT.close(cl.closest(".mt-modal-back")); }
    const t = e.target.closest("[data-mt-toast]");
    if (t) MT.toast(t.dataset.mtToast);
  });
  doc.addEventListener("keydown", (e) => {
    const top = stack[stack.length - 1];
    if (!top) return;
    if (e.key === "Escape") { e.preventDefault(); top.dispatchEvent(new CustomEvent("mt:esc")); if (!top.hidden) MT.close(top); }
    if (e.key === "Tab") {   // 초점 가두기
      const f = $$(FOCUSABLE, top);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", () => MT.init()); else MT.init();
})();
