/**
 * 고객센터 — 공지사항(관리자가 쓰고 앱이 읽음) · 1:1 문의 답변(관리자가 달고 앱이 읽음).
 * 프로토타입 : 관리자 쪽 저장은 브라우저 localStorage — 공지 NOTICES_STORAGE_KEY, 답변 ANSWERS_STORAGE_KEY.
 *   문의 자체는 앱 저장소(meeting-app-v1 의 inquiries)에 있고, 답변은 따로 저장해 앱이 합쳐 읽는다
 *   (두 화면이 같은 칸을 동시에 덮어쓰지 않게).
 *   운영팀 안내(신고 건에서 관리자가 회원에게 보냄)는 OPS_STORAGE_KEY — 앱이 알림 · 대화방에 합쳐 보여 준다.
 * 본 개발 : /api/admin/notices · /api/admin/inquiries · /api/admin/reports/{id}/ops-notice 로.
 */
import { MOCK_NOTICES, type Notice } from '../mocks';

export type { Notice };
export const NOTICE_TAGS: Notice['tag'][] = ['공지', '이벤트', '업데이트', '점검'];
export const NOTICES_STORAGE_KEY = 'meeting-notices-v1';
export const ANSWERS_STORAGE_KEY = 'meeting-answers-v1';

/** 관리자가 단 답변 — 문의 id 별 */
export interface InquiryAnswer { answer: string; answeredAt: string; by: string }
export type AnswerMap = Record<string, InquiryAnswer>;

function readState<T>(key: string, pick: (st: Record<string, unknown>) => T | undefined, fallback: T): T {
  try {
    if (typeof localStorage === 'undefined') return fallback;
    const raw = localStorage.getItem(key);
    const st = raw ? JSON.parse(raw).state : null;
    const v = st ? pick(st) : undefined;
    return v ?? fallback;
  } catch {
    return fallback;
  }
}

/** 공지 — 관리자 저장분(zustand persist { state: { notices } }) · 없으면 예시 */
export const readNoticesFromStorage = (): Notice[] =>
  readState(NOTICES_STORAGE_KEY, (st) => (Array.isArray(st.notices) ? (st.notices as Notice[]) : undefined), MOCK_NOTICES);

/** 답변 — 관리자 저장분 { state: { answers } } */
export const readAnswersFromStorage = (): AnswerMap =>
  readState(ANSWERS_STORAGE_KEY, (st) => (st.answers && typeof st.answers === 'object' ? (st.answers as AnswerMap) : undefined), {});

/** 고정 먼저 · 최신순 */
export const sortNotices = (list: Notice[]) => [...list].sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.at.localeCompare(a.at));

/** 문의 목록에 답변 합치기 → status DONE */
export function withAnswers<T extends { id: string; status: 'WAIT' | 'DONE'; answer?: string; answeredAt?: string }>(list: T[], answers: AnswerMap): T[] {
  return list.map((q) => (answers[q.id] ? { ...q, status: 'DONE' as const, answer: answers[q.id].answer, answeredAt: answers[q.id].answeredAt } : q));
}

/* ---------- 운영팀 안내 (신고 건) ---------- */
export const OPS_STORAGE_KEY = 'meeting-ops-v1';
export type OpsTarget = 'TARGET' | 'REPORTER' | 'BOTH';
export const OPS_TARGETS: Record<OpsTarget, string> = { TARGET: '신고 대상에게', REPORTER: '신고한 사람에게', BOTH: '두 사람 모두에게 (대화방에도)' };
export const OPS_TEXT_MAX = 200;
/** 자주 쓰는 안내 — 눌러서 넣고 고쳐 쓴다 */
export const OPS_TEMPLATES: { label: string; text: string }[] = [
  { label: '연락처 · 송금 요구', text: '대화 중 연락처 · 계좌 · 송금을 요구하는 것은 이용 규칙 위반이에요. 계속되면 이용이 제한될 수 있어요.' },
  { label: '불쾌한 표현', text: '상대가 불편함을 느낀 표현이 신고됐어요. 서로 존중하는 대화 부탁드려요. 반복되면 이용이 제한될 수 있어요.' },
  { label: '신고 접수 확인', text: '신고해 주신 내용을 운영팀이 확인하고 있어요. 처리 결과는 알림으로 알려 드릴게요.' },
  { label: '만남 안전 안내', text: '첫 만남은 사람이 많은 공개된 장소에서 해 주세요. 불편한 일이 생기면 바로 신고해 주세요.' },
];

/** 관리자가 보낸 운영팀 안내 — to 는 받는 회원 id. BOTH 이고 대화방이 있으면 대화방에도 보인다 */
export interface OpsNotice { id: string; reportId: string; roomId?: string; target: OpsTarget; to: string[]; text: string; at: string; by: string }
/** 신고된 대화 열람 기록 — 신고 id 별 */
export type OpsViewMap = Record<string, { by: string; at: string }[]>;

export const readOpsFromStorage = (): OpsNotice[] =>
  readState(OPS_STORAGE_KEY, (st) => (Array.isArray(st.ops) ? (st.ops as OpsNotice[]) : undefined), []);
