/* ==========================================================================
   guide.js — 스타일가이드 내용 (window.GUIDE) · 그리기는 ui.js · 아이콘은 icons.js
   - 모든 예시는 관리자 웹과 같은 클래스(css/main.css)로 그린다 → 가이드와 화면이 어긋나지 않는다
   - 항목 : { id, title, short, desc, cls, icon, render(), examples[], spec[[…]], specHead, rules[[ok, 제목, 설명]], screens[[번호, 이름, 명세서 구역]] }
   - 예시 : { title, desc, html | () => html, col, app }
   ========================================================================== */
(function () {
  const ic = (n, c = "") => window.MT.ic(n, c);
  const sw = (list) => `<div class="gd-swatches">${list.map(([v, label]) => `<div class="gd-swatch"><div class="gd-swatch__chip" style="background:var(${v})"></div><div class="gd-swatch__name"><b>${v}</b><span data-token="${v}"></span><span>${label}</span></div></div>`).join("")}</div>`;
  const tree = (t) => `<div class="gd-tree">${t.replace(/(#.*)$/gm, '<span class="c">$1</span>')}</div>`;

  /* ───────── 조각 (예시용 HTML) ───────── */
  const P = {
    avatar: (ch, a, b, size = 36) => `<span class="mt-avatar" style="width:${size / 10}rem;height:${size / 10}rem;font-size:${(size * 0.42) / 10}rem;background:linear-gradient(135deg,${a},${b})">${ch}</span>`,
    who: (ch, a, b, name, sub) => `<span class="mt-who">${P.avatar(ch, a, b)}<span><b>${name}</b><small>${sub}</small></span></span>`,
  };

  window.GUIDE = {
    name: "미팅 스타일가이드",
    intro: "「따뜻한 대화」 A안 (docs/05_디자인_컨셉.md). 사진이 먼저 · 한 화면에 한 가지 행동 · 안전 기능(신고 · 차단)은 두 번 터치 안에. 관리자 웹(src)은 <code>css/common.css</code> 토큰과 <code>css/main.css</code> 클래스만 쓴다. 앱(React Native)은 CSS 를 못 읽으므로 <code>app/src/theme/index.ts</code> 에 같은 값을 둔다.",
    groups: [
      { title: "시작하기", items: [
        { id: "files", title: "파일 구조 · 불러오는 순서", icon: "dashboard", short: "common → main → style · icons → mt",
          render: () => `<p class="gd-lead">디자인은 <code>frontend/assets</code> 에서 정의하고, <code>src</code> 는 그 값을 토대로 화면만 조립한다.</p>` + tree(`frontend/assets/
├── css/common.css     # 1 토큰 --mt-* · 2 초기화 · 3 글자 · 4 아이콘 · 5 유틸 · 6 움직임
├── css/main.css       # 컴포넌트 .mt-{블록}__{자식}--{변형} · is-{상태}
├── css/style.css      # 이 문서(gd-) 전용 — 화면에서는 안 불러옴
├── js/icons.js        # 아이콘 스프라이트 · MT.ic()
├── js/mt.js           # 토스트 · 확인 창 · 겹침 층 · 탭 (data-mt-*)
├── js/guide.js        # 이 가이드 내용 (window.GUIDE)
├── js/ui.js           # 이 가이드 그리기
├── 스타일가이드.html
└── 화면명세서.html
frontend/src/main.tsx  # import '@assets/css/common.css' · main.css · js/icons.js
frontend/src/styles/   # 한 화면에만 필요한 배치가 생길 때만 (토큰만 써서)`),
          rules: [[1, "토큰 · 클래스로", "색 · 크기 · 간격은 var(--mt-*) 로. 새 모양이 필요하면 main.css 에 블록을 더한다."], [0, "src 에 값 직접 쓰기", "style={{ color: '#ff6b6b' }} · fontSize: 13 처럼 쓰지 않는다. 예외 : 데이터에서 오는 값(프로필 사진 그라데이션)."]] },
      ] },
      { title: "기초", items: [
        { id: "color", title: "색", icon: "heart", short: "코랄 → 피치 · 따뜻한 흰 바탕",
          render: () => `<h2 class="gd-h2">포인트</h2>${sw([["--mt-primary", "주 버튼 · 좋아요 · 핵심 숫자"], ["--mt-primary-2", "그라데이션 끝"], ["--mt-primary-soft", "고른 표시 바탕"], ["--mt-primary-light", "차트 막대"]])}
            <h2 class="gd-h2">글자 · 면</h2>${sw([["--mt-ink", "제목 · 본문"], ["--mt-ink-2", "보조"], ["--mt-ink-3", "흐림 (읽어야 하는 글엔 X)"], ["--mt-bg", "앱 바탕"], ["--mt-bg-admin", "관리자 바탕"], ["--mt-surface", "카드 · 입력"], ["--mt-surface-2", "표 머리 · 칩"], ["--mt-line", "구분선"], ["--mt-line-strong", "입력 테두리"], ["--mt-bubble-you", "상대 말풍선"]])}
            <h2 class="gd-h2">상태</h2>${sw([["--mt-danger", "신고 · 정지"], ["--mt-ok", "정상 · 완료"], ["--mt-warn", "기간 정지 · 안내"], ["--mt-info", "랜덤 · 정보"]])}`,
          rules: [[1, "색 + 글자", "상태 배지는 색 + 글자(필요하면 선 아이콘)를 같이."], [0, "코랄 남발", "주 버튼(그라데이션)은 한 화면에 하나."]] },
        { id: "type", title: "글자", icon: "info", short: "Pretendard · 1rem = 10px",
          render: () => `<div class="gd-type">${[["--mt-fs-h1 · 2.4rem", "화면 제목", "font-size:var(--mt-fs-h1);font-weight:800"], ["--mt-fs-stat · 3rem", "58", "font-size:var(--mt-fs-stat);font-weight:800"], ["--mt-fs-h2 · 1.6rem", "구역 제목", "font-size:var(--mt-fs-h2);font-weight:700"], ["--mt-fs-base · 1.4rem", "본문 — 관심사가 통하는 사람을 가까이에서", ""], ["--mt-fs-sm · 1.3rem", "보조 설명", "font-size:var(--mt-fs-sm);color:var(--mt-ink-2)"], ["--mt-fs-xs · 1.2rem", "표 머리 · 배지", "font-size:var(--mt-fs-xs);color:var(--mt-ink-3)"]].map(([k, t, s]) => `<div class="gd-type__row"><code>${k}</code><span style="${s}">${t}</span></div>`).join("")}</div>` },
        { id: "space", title: "간격 · 모양 · 그림자", icon: "dashboard", short: "4 단위 · 모서리 4단계",
          render: () => `<div class="gd-scale">${[4, 8, 12, 16, 20, 24, 28, 36].map((v, i) => `<div class="gd-scale__item"><i style="width:${v / 10}rem;height:${v / 10}rem"></i>sp-${[1, 2, 3, 4, 5, 6, 7, 9][i]}</div>`).join("")}</div>`,
          spec: [["--mt-r-sm · md · lg · pill", "0.8 · 1.2 · 2rem · 알약", "버튼 · 입력 / 카드 / 앱 카드 · 시트 / 배지 · 칩"], ["--mt-shadow · --mt-shadow-pop", "1단 · 팝업", "카드 / 시연 폰 · 팝업"], ["--mt-z-*", "sticky 10 · modal 50 · toast 60", "z-index 는 숫자 대신 토큰"], ["--mt-touch", "4.4rem", "누르는 곳 최소 크기"]] },
        { id: "motion", title: "움직임", icon: "heart", short: "시간 · 곡선 · 줄이기 설정",
          spec: [["--mt-dur-fast · base · slow", ".15s · .22s · .4s", "호버 / 팝업 · 토스트 / 매칭 팝업"], ["--mt-ease-standard", "cubic-bezier(.2,0,0,1)", "대부분"], ["--mt-ease-spring", "cubic-bezier(.34,1.4,.64,1)", "좋아요 · 매칭 — 튀는 느낌"], ["prefers-reduced-motion", "움직임 끔", "html.mt-reduce 로 흉내 (위 막대 버튼)"]],
          examples: [{ title: "토스트 · 확인 창 (mt.js)", html: `<button class="mt-btn" data-mt-toast="정지했어요">토스트</button><button class="mt-btn mt-btn--danger" onclick="MT.confirm({title:'영구 정지할까요?',desc:'되돌릴 수 없어요.',ok:'정지',danger:true}).then(v=>MT.toast(v?'정지했어요':'취소했어요'))">확인 창</button>` }] },
        { id: "icons", title: "아이콘", icon: "search", cls: "mt-ic", short: "선 24×24 · 글자색",
          render: () => `<p class="gd-p"><code>&lt;svg class="mt-ic"&gt;&lt;use href="#i-이름"/&gt;&lt;/svg&gt;</code> · React 는 <code>&lt;Icon name="이름" /&gt;</code></p><div class="gd-icons">${window.MT.icons.map((n) => `<div>${ic(n)}${n}</div>`).join("")}</div>` },
      ] },
      { title: "기본 부품", items: [
        { id: "button", title: "버튼", cls: "mt-btn", icon: "arrow-right", short: "주 · 기본 · 위험 · 투명",
          examples: [{ title: "종류", html: `<button class="mt-btn mt-btn--primary">주 버튼</button><button class="mt-btn">기본</button><button class="mt-btn mt-btn--danger">영구 정지</button><button class="mt-btn mt-btn--ghost">취소</button><button class="mt-btn" disabled>비활성</button>` },
            { title: "크기", html: `<button class="mt-btn mt-btn--sm">작게</button><button class="mt-btn">기본</button><button class="mt-btn mt-btn--primary mt-btn--lg">관리자 페이지 →</button>` }],
          spec: [["mt-btn", "3.6rem", "흰 바탕 선 버튼"], ["--primary", "그라데이션", "화면에 하나"], ["--danger", "빨강", "정지 · 삭제"], ["--sm · --lg", "3rem · 4.4rem", ""], ["is-loading", "도는 표시", "MT.busy(btn, true)"]],
          rules: [[1, "동사로", "정지 · 해제 · 저장 · 처리 완료"], [0, "주 버튼 두 개", "한 화면 핵심 행동은 하나"]] },
        { id: "input", title: "입력 · 고르기 · 탭", cls: "mt-input · mt-select · mt-tabs", icon: "search", short: "검색 · 필터",
          examples: [{ title: "도구 줄", html: `<div class="mt-toolbar" style="margin:0"><input class="mt-input" placeholder="닉네임 · 지역 검색"><select class="mt-select"><option>모든 상태</option></select><div class="mt-tabs" data-mt-tabs><button class="is-on" data-mt-tab="p">미처리 3</button><button data-mt-tab="r">조치 완료</button><button data-mt-tab="a">전체</button></div></div>` },
            { title: "여러 줄 · 고르기 묶음", col: true, html: `<textarea class="mt-textarea" placeholder="처리 메모 (필수)"></textarea><div class="mt-choice"><label class="is-on"><input type="radio" name="s" checked>경고</label><label><input type="radio" name="s">7일 정지</label><label><input type="radio" name="s">영구 정지</label></div>` }] },
        { id: "badge", title: "배지 · 칩", cls: "mt-badge · mt-chip", icon: "info", short: "상태 · 관심사",
          examples: [{ title: "배지", html: `<span class="mt-badge mt-badge--success">정상</span><span class="mt-badge mt-badge--warning"><svg class="mt-ic"><use href="#i-pause"/></svg>정지</span><span class="mt-badge mt-badge--danger"><svg class="mt-ic"><use href="#i-ban"/></svg>영구 정지</span><span class="mt-badge mt-badge--primary"><svg class="mt-ic"><use href="#i-pin"/></svg>근처</span><span class="mt-badge mt-badge--info"><svg class="mt-ic"><use href="#i-dice"/></svg>랜덤</span><span class="mt-badge">↩ 나감</span>` },
            { title: "칩", html: `<div class="mt-chips"><span class="mt-chip is-on">여행</span><span class="mt-chip is-on">맛집</span><span class="mt-chip">영화</span><span class="mt-chip">러닝<button class="mt-chip__x" aria-label="삭제">×</button></span></div>` }] },
        { id: "card", title: "카드 · 구역", cls: "mt-card · mt-section", icon: "dashboard", short: "흰 면 · 1단 그림자",
          examples: [{ title: "구역 카드", col: true, html: `<div class="mt-card mt-section" style="max-width:48rem"><div class="mt-section__title"><h2>먼저 볼 신고</h2><a class="mt-sub" href="#">전체 →</a></div><div class="mt-who mt-who--between">${P.who("시", "#FDCB82", "#F78CA0", "시우", "금전 요구 · 사기 · 영업")}<span class="mt-muted mt-small">4시간 전</span></div></div>` }] },
      ] },
      { title: "데이터 표시", items: [
        { id: "stat", title: "숫자 상자", cls: "mt-stat", icon: "dashboard", short: "대시보드 4칸",
          examples: [{ title: "대시보드", col: true, html: `<div class="mt-grid mt-grid--4"><div class="mt-card mt-stat"><div class="mt-stat__label">오늘 가입</div><div class="mt-stat__value">58</div><div class="mt-stat__delta">▲ 5 어제보다</div></div><div class="mt-card mt-stat"><div class="mt-stat__label">오늘 매칭</div><div class="mt-stat__value">121</div><div class="mt-stat__delta">▲ 10 어제보다</div></div><div class="mt-card mt-stat"><div class="mt-stat__label">지금 접속 중</div><div class="mt-stat__value">11</div><div class="mt-stat__delta">전체 회원 18명</div></div><div class="mt-card mt-stat is-hot"><div class="mt-stat__label">미처리 신고</div><div class="mt-stat__value">3</div><div class="mt-stat__delta">처리 목표 24시간 안</div></div></div>` }] },
        { id: "table", title: "표 · 사람 한 줄", cls: "mt-table · mt-who · mt-avatar", icon: "users", short: "회원 · 신고 · 매칭 목록",
          examples: [{ title: "회원 목록", col: true, html: `<div class="mt-card"><table class="mt-table"><thead><tr><th>회원</th><th>상태</th><th>받은 신고</th></tr></thead><tbody><tr class="is-click"><td>${P.who("봄", "#FF9A8B", "#FF6A88", "봄날", "m-user1")}</td><td><span class="mt-badge mt-badge--success">정상</span></td><td class="mt-muted">0</td></tr><tr class="is-click"><td>${P.who("시", "#FDCB82", "#F78CA0", "시우", "m-008")}</td><td><span class="mt-badge mt-badge--warning"><svg class="mt-ic"><use href="#i-pause"/></svg>정지</span></td><td><span class="mt-badge mt-badge--danger">2건</span></td></tr></tbody></table></div>` }],
          rules: [[1, "줄 전체 누르기", "tr.is-click — 상세로"], [0, "대화 내용 목록에", "대화는 신고 건 상세에서 근거 부분만"]] },
        { id: "evidence", title: "신고 근거 대화", cls: "mt-evidence · mt-bubble", icon: "chat", short: "신고 시점 앞뒤만",
          examples: [{ title: "근거", col: true, html: `<div class="mt-evidence"><div class="mt-bubble mt-bubble--target">제가 쓰는 앱 있는데 한 달에 30% 수익 나요<small>시우 · 신고 대상</small></div><div class="mt-bubble mt-bubble--reporter">아니요 별로요..<small>봄날 · 신고한 사람</small></div></div>` }] },
        { id: "note", title: "안내 띠 · 빈 상태", cls: "mt-note · mt-empty", icon: "info", short: "프로토타입 안내",
          examples: [{ title: "안내 · 빈", col: true, html: `<div class="mt-note" style="margin:0">ⓘ 프로토타입 — 숫자는 모두 예시 데이터예요.</div><div class="mt-card mt-empty">조건에 맞는 신고가 없어요</div>` }] },
      ] },
      { title: "화면 틀", items: [
        { id: "admin", title: "관리자 틀", cls: "mt-admin · mt-page-head", icon: "settings", short: "왼쪽 메뉴 23.2rem + 본문",
          spec: [["mt-admin__side", "23.2rem · sticky", "메뉴 · 미처리 신고 수 (mt-admin__count)"], ["mt-admin__nav.is-active", "코랄 옅은 바탕", "지금 화면"], ["mt-admin__main", "2.8rem 3.6rem", "본문"], ["태블릿 56.25em 이하", "메뉴가 위로", ""]],
          screens: [["W-02", "대시보드", "admin"], ["W-03", "회원", "admin"], ["W-05", "신고", "admin"]] },
        { id: "demo", title: "시연 홈 · 폰 틀", cls: "mt-demo · mt-phone", icon: "phone", short: "user1 · user2 폰 두 대",
          spec: [["mt-phone", "39 × 80rem", "iframe /app/?as=user1"], ["mt-phone__notch", "", "장식"], ["mt-demo__side", "30rem", "해 볼 것 · 임시 계정"]],
          screens: [["D-01", "시연 홈", "demo"]] },
      ] },
    ],
  };
})();
