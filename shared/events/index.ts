/**
 * 이벤트 배너 — 관리자(관리자 웹 › 이벤트 관리)가 만들고 앱 홈 맨 위 슬라이드가 읽는다.
 * 프로토타입 : 관리자 설정은 브라우저 localStorage(EVENTS_STORAGE_KEY)에 저장되고 같은 주소의 앱이 읽는다.
 * 본 개발 : 서버가 기간 · 노출 순서대로 내려 주고 배너 이미지는 파일 저장소에.
 */

/** 배너를 누르면 갈 앱 화면 */
export const EVENT_LINKS = {
  NONE: '이동 없음',
  Shop: '충전',
  Notice: '공지사항',
  Rate: '첫인상 평가',
  Explore: '탐색',
  Likes: '좋아요',
  EditProfile: '프로필 수정',
  Support: '고객센터',
} as const;
export type EventLink = keyof typeof EVENT_LINKS;

export interface EventBanner {
  id: string;
  title: string;
  /** 두 번째 줄 */
  sub: string;
  /** 예전 이모지 칸 — 화면에 쓰지 않는다 (2026-12-24 · 선 아이콘 · 글자만) */
  emoji?: string;
  /** 배경 그라데이션 (프로토타입 — 본 개발은 배너 이미지) */
  colors: [string, string];
  link: EventLink;
  /** 기간 — 비우면 늘 (YYYY-MM-DD) */
  startDate?: string;
  endDate?: string;
  active: boolean;
}

export const EVENTS_STORAGE_KEY = 'meeting-events-v1';

export const DEFAULT_EVENTS: EventBanner[] = [
  { id: 'ev-1', title: '연말 충전 이벤트', sub: '하트 30개 이상 충전하면 5개 더', colors: ['#FF6B6B', '#FF9A76'], link: 'Shop', endDate: '2026-12-31', active: true },
  { id: 'ev-2', title: '첫인상 평가 오픈', sub: '새로 온 이성 평가하고 나와 맞는 사람 찾기', colors: ['#A18CD1', '#FBC2EB'], link: 'Rate', active: true },
  { id: 'ev-3', title: '안전한 만남 수칙', sub: '첫 만남은 공개된 장소에서 · 연락처는 천천히', colors: ['#43C6AC', '#8FD3F4'], link: 'Notice', active: true },
];

/** 오늘 보여 줄 배너 — 켜져 있고 기간 안 (순서는 목록 순서) */
export function liveEvents(list: EventBanner[], today = new Date().toISOString().slice(0, 10)): EventBanner[] {
  return list.filter((e) => e.active && (!e.startDate || e.startDate <= today) && (!e.endDate || e.endDate >= today));
}

/** 웹에서 관리자 설정 읽기 (zustand persist 모양 { state: { events } }) — 없거나 깨졌으면 기본값 */
export function readEventsFromStorage(): EventBanner[] {
  try {
    if (typeof localStorage === 'undefined') return DEFAULT_EVENTS;
    const raw = localStorage.getItem(EVENTS_STORAGE_KEY);
    const st = raw ? JSON.parse(raw).state : null;
    return st && Array.isArray(st.events) ? st.events : DEFAULT_EVENTS;
  } catch {
    return DEFAULT_EVENTS;
  }
}
