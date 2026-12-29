/* ==========================================================================
   ui.js — 스타일가이드 그리기 (내용은 guide.js 의 window.GUIDE · 아이콘은 icons.js · 동작은 mt.js)
   - 주소 #/항목id 로 이동 (#/ = 개요). 왼쪽 목차 · 위 막대 · 이전/다음 · 찾기
   - 예시 : 미리보기(실제 main.css 클래스) + 코드 보기 · 복사 + 명세 표 + 규칙 + 쓰는 화면(명세서 링크)
   ========================================================================== */
(function () {
  const G = window.GUIDE;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const ic = (n, c) => window.MT.ic(n, c);
  const items = G.groups.flatMap((g) => g.items.map((it) => ({ ...it, group: g.title })));
  const byId = Object.fromEntries(items.map((it) => [it.id, it]));

  /* ---------- 코드 : HTML 줄바꿈 · 들여쓰기 · 색 ---------- */
  function pretty(html) {
    const out = [];
    let depth = 0;
    const VOID = /^<(img|input|br|hr|use|path|circle)\b/i;
    html.replace(/>\s+</g, "><").split(/(?=<)|(?<=>)/).forEach((tok) => {
      tok = tok.trim();
      if (!tok) return;
      if (/^<\//.test(tok)) depth = Math.max(0, depth - 1);
      out.push("  ".repeat(depth) + tok);
      if (/^<[^/!]/.test(tok) && !VOID.test(tok) && !/\/>$/.test(tok)) depth++;
    });
    const merged = [];
    for (let i = 0; i < out.length; i++) {
      const a = out[i], b = out[i + 1], c = out[i + 2];
      if (b && c && /^\s*<[^/]/.test(a) && !/^\s*</.test(b) && /^\s*<\//.test(c) && (a + b + c).length < 140) { merged.push(a + b.trim() + c.trim()); i += 2; }
      else merged.push(a);
    }
    return merged.join("\n");
  }
  function color(code) {
    return esc(code)
      .replace(/(&lt;\/?)([\w-]+)/g, '$1<span class="t">$2</span>')
      .replace(/([\w-:]+)=(&quot;|")(.*?)(\2)/g, '<span class="a">$1</span>=<span class="s">"$3"</span>');
  }

  /* ---------- 예시 하나 ---------- */
  function example(ex, i) {
    const raw = typeof ex.html === "function" ? ex.html() : ex.html;
    return `<div class="gd-example" data-ex="${i}">
      <div class="gd-example__head"><b>${ex.title || "예시"}</b>${ex.desc ? `<span>${ex.desc}</span>` : ""}
        <div class="gd-example__tools"><button class="gd-btn" data-act="code">코드</button><button class="gd-btn" data-act="copy"><span>복사</span></button></div></div>
      <div class="gd-example__stage ${ex.col ? "is-col" : ""} ${ex.app ? "is-app" : ""}">${raw}</div><pre class="gd-code">${color(pretty(raw))}</pre><textarea hidden>${esc(pretty(raw))}</textarea></div>`;
  }

  /* ---------- 페이지 ---------- */
  function page(it) {
    const idx = items.indexOf(it);
    const prev = items[idx - 1], next = items[idx + 1];
    const spec = it.spec ? `<h2 class="gd-h2">명세</h2><table class="gd-table"><tr>${(it.specHead || ["클래스 · 토큰", "값 · 크기", "설명"]).map((h) => `<th>${h}</th>`).join("")}</tr>${it.spec.map((r) => `<tr>${r.map((c, j) => `<td>${j === 0 ? `<code>${c}</code>` : c}</td>`).join("")}</tr>`).join("")}</table>` : "";
    const rules = it.rules ? `<h2 class="gd-h2">이렇게 · 이렇게 하지 않기</h2><div class="gd-rules">${it.rules.map(([ok, t, d]) => `<div class="gd-rule gd-rule--${ok ? "ok" : "no"}"><b>${ok ? "○" : "✕"} ${t}</b>${d}</div>`).join("")}</div>` : "";
    const screens = it.screens ? `<h2 class="gd-h2">쓰는 화면</h2><div class="gd-screens">${it.screens.map(([n, t, sec]) => `<a href="화면명세서.html#${sec}" target="_blank"><b>${n}</b>${t}</a>`).join("")}</div>` : "";
    return `<div class="gd-crumb">${it.group}${it.cls ? ` · <code>${it.cls}</code>` : ""}</div><h1 class="gd-h1">${it.title}</h1>${it.desc ? `<p class="gd-lead">${it.desc}</p>` : ""}
      ${it.render ? it.render() : ""}
      ${(it.examples || []).map(example).join("")}
      ${spec}${rules}${screens}
      <div class="gd-pager">${prev ? `<a href="#/${prev.id}">이전<b>${prev.title}</b></a>` : "<span></span>"}${next ? `<a href="#/${next.id}">다음<b>${next.title}</b></a>` : ""}</div>`;
  }
  function overview() {
    return `<h1 class="gd-h1">${G.name}</h1><p class="gd-lead">${G.intro}</p>
      ${G.groups.map((g) => `<h2 class="gd-h2">${g.title}</h2><div class="gd-grid">${g.items.map((it) => `<a class="gd-card" href="#/${it.id}"><div class="gd-card__thumb"><span style="color:var(--mt-primary)">${ic(it.icon || "dashboard", "mt-ic--lg")}</span></div><div class="gd-card__body"><b>${it.title}</b><span>${it.short || ""}</span></div></a>`).join("")}</div>`).join("")}`;
  }

  /* ---------- 틀 ---------- */
  function side(cur) {
    return `<label class="gd-side__search">${ic("search", "mt-ic--sm")}<input type="search" placeholder="찾기 (예: 버튼, mt-card)" data-search></label>
      <a href="#/" class="${!cur ? "is-on" : ""}">개요</a>
      ${G.groups.map((g) => `<div class="gd-side__group">${g.title}</div>${g.items.map((it) => `<a href="#/${it.id}" data-key="${(it.title + " " + (it.cls || "") + " " + it.id).toLowerCase()}" class="${cur === it.id ? "is-on" : ""}">${it.title}</a>`).join("")}`).join("")}`;
  }
  function render() {
    const id = (location.hash.match(/^#\/([\w-]*)/) || [])[1] || "";
    const it = byId[id];
    $(".gd-side").innerHTML = side(it && it.id);
    $(".gd-main").innerHTML = it ? page(it) : overview();
    document.querySelectorAll(".gd-top__nav a").forEach((a) => a.classList.toggle("is-on", it ? a.dataset.group === it.group : a.dataset.group === ""));
    document.title = (it ? it.title + " · " : "") + G.name;
    // 색 견본 — common.css 에서 실제 값을 읽어 적는다 (값을 바꾸면 여기도 따라 바뀜)
    const css = getComputedStyle(document.documentElement);
    document.querySelectorAll("[data-token]").forEach((s) => (s.textContent = css.getPropertyValue(s.dataset.token).trim()));
    if (window.MT && window.MT.init) window.MT.init($(".gd-main"));
    window.scrollTo(0, 0);
  }

  document.addEventListener("click", (e) => {
    const b = e.target.closest(".gd-example [data-act]");
    if (!b) return;
    const ex = b.closest(".gd-example");
    if (b.dataset.act === "code") { ex.classList.toggle("is-code"); b.classList.toggle("is-on"); }
    if (b.dataset.act === "copy" && navigator.clipboard) {
      navigator.clipboard.writeText(ex.querySelector("textarea").value).then(() => { const s = b.querySelector("span"); s.textContent = "복사됨"; setTimeout(() => (s.textContent = "복사"), 1200); });
    }
  });
  document.addEventListener("input", (e) => {
    if (!e.target.matches("[data-search]")) return;
    const q = e.target.value.trim().toLowerCase();
    document.querySelectorAll(".gd-side a[data-key]").forEach((a) => (a.style.display = !q || a.dataset.key.includes(q) ? "" : "none"));
  });
  // 움직임 줄이기 흉내 — OS 설정 없이 QA 하려고
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-gd-reduce]");
    if (!b) return;
    const on = document.documentElement.classList.toggle("mt-reduce");
    b.classList.toggle("is-on", on);
    b.lastChild.textContent = on ? "움직임 줄임 켜짐" : "움직임 줄이기";
  });
  window.addEventListener("hashchange", render);
  $(".gd-top__nav").innerHTML = `<a href="#/" data-group="">개요</a>` + G.groups.map((g) => `<a href="#/${g.items[0].id}" data-group="${g.title}">${g.title}</a>`).join("");
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(render); else render();
  window.GUIDE_UI = { render, pretty };
})();
