/**
 * 공통 고정값 — 관심사 목록 · 신고 사유 · 제재 단계 · 매칭 기본값.
 * 근거: docs/06_정책.md (값은 제안값, 고객 확정 전)
 */
import type { LookingFor, Member, MatchSettings, MemberStatus, ReportReason, ReportStatus, SanctionLevel } from '../types';

export const SERVICE_NAME = '미팅';

export interface Interest {
  id: string;
  label: string;
  emoji: string;
  group: string;
}

export const INTERESTS: Interest[] = [
  { id: 'travel', label: '여행', emoji: '✈️', group: '여가' },
  { id: 'camping', label: '캠핑', emoji: '🏕️', group: '여가' },
  { id: 'cafe', label: '카페 투어', emoji: '☕', group: '여가' },
  { id: 'food', label: '맛집', emoji: '🍜', group: '여가' },
  { id: 'cooking', label: '요리', emoji: '🍳', group: '여가' },
  { id: 'wine', label: '와인', emoji: '🍷', group: '여가' },
  { id: 'movie', label: '영화', emoji: '🎬', group: '문화' },
  { id: 'music', label: '음악', emoji: '🎧', group: '문화' },
  { id: 'concert', label: '공연', emoji: '🎤', group: '문화' },
  { id: 'book', label: '독서', emoji: '📚', group: '문화' },
  { id: 'exhibit', label: '전시', emoji: '🖼️', group: '문화' },
  { id: 'photo', label: '사진', emoji: '📷', group: '문화' },
  { id: 'running', label: '러닝', emoji: '🏃', group: '운동' },
  { id: 'gym', label: '헬스', emoji: '🏋️', group: '운동' },
  { id: 'hiking', label: '등산', emoji: '⛰️', group: '운동' },
  { id: 'yoga', label: '요가', emoji: '🧘', group: '운동' },
  { id: 'tennis', label: '테니스', emoji: '🎾', group: '운동' },
  { id: 'swim', label: '수영', emoji: '🏊', group: '운동' },
  { id: 'game', label: '게임', emoji: '🎮', group: '취미' },
  { id: 'pet', label: '반려동물', emoji: '🐶', group: '취미' },
  { id: 'drawing', label: '그림', emoji: '🎨', group: '취미' },
  { id: 'plant', label: '식물', emoji: '🪴', group: '취미' },
  { id: 'drive', label: '드라이브', emoji: '🚗', group: '취미' },
  { id: 'baking', label: '베이킹', emoji: '🧁', group: '취미' },
];

export const INTEREST_MAP: Record<string, Interest> = Object.fromEntries(INTERESTS.map((i) => [i.id, i]));

/** 신고할 때 근거로 첨부하는 최근 대화 수 (신고자 동의 시) — 운영팀은 이것만 본다 */
export const REPORT_EVIDENCE_MAX = 20;

export const REPORT_REASONS: Record<ReportReason, string> = {
  SEXUAL: '음란 · 성적 불쾌감',
  ABUSE: '욕설 · 혐오',
  SCAM: '금전 요구 · 사기 · 영업',
  IMPERSONATION: '사칭 · 타인 사진',
  MINOR: '미성년자로 보임',
  ETC: '기타',
};

export const REPORT_STATUS: Record<ReportStatus, string> = {
  PENDING: '미처리',
  RESOLVED: '조치 완료',
  DISMISSED: '위반 없음',
};

export const SANCTION_LEVELS: Record<SanctionLevel, { label: string; days?: number }> = {
  WARNING: { label: '경고' },
  SUSPEND_7: { label: '7일 정지', days: 7 },
  SUSPEND_30: { label: '30일 정지', days: 30 },
  BAN: { label: '영구 정지' },
};

export const MEMBER_STATUS: Record<MemberStatus, string> = {
  ACTIVE: '정상',
  SUSPENDED: '정지',
  BANNED: '영구 정지',
  WITHDRAWN: '탈퇴',
};

export const DEFAULT_MATCH_SETTINGS: MatchSettings = {
  maxDistanceKm: 10,
  autoExpandKm: 50,
  dailyLikes: 5,
  dailyRandom: 3,
  randomAcceptSec: 10,
  ageMin: 19,
  autoBanReports: 3,
};

/** 자동 영구 정지 기준 (기본) — 관리자가 위반으로 확인한 신고 건수 */
export const AUTO_BAN_REPORTS = 3;

/**
 * 자동 영구 정지 대상인가 — 접수만 된 신고(PENDING)와 반려(DISMISSED)는 세지 않고, 관리자가 위반으로 확인(RESOLVED)한 신고만 센다.
 * 같은 신고자의 확인 건은 1건. threshold 0 이면 끔. 돌려주는 값 = 센 확인 건수 (대상이 아니면 0)
 */
export function autoBanCount(reports: { targetId: string; reporterId: string; status: string }[], targetId: string, threshold: number = AUTO_BAN_REPORTS): number {
  if (!threshold) return 0;
  const n = new Set(reports.filter((r) => r.targetId === targetId && r.status === 'RESOLVED').map((r) => r.reporterId)).size;
  return n >= threshold ? n : 0;
}

/** 상대에게 보이는 거리 — 정확한 값 대신 구간 */
export function distanceLabel(km: number): string {
  if (km < 1) return '1km 이내';
  if (km < 3) return '3km 이내';
  if (km < 5) return '5km 이내';
  if (km < 10) return '10km 이내';
  return `${Math.round(km / 10) * 10}km 근처`;
}

/** 관심사 겹치는 개수 */
export function commonInterests(a: string[], b: string[]): string[] {
  const set = new Set(b);
  return a.filter((x) => set.has(x));
}

/* ───────── 프로필 상세 ───────── */
export const LOOKING_FOR: Record<LookingFor, { label: string; emoji: string }> = {
  SERIOUS: { label: '진지한 만남', emoji: '💍' },
  FRIEND_FIRST: { label: '친구부터 천천히', emoji: '🤝' },
  CASUAL: { label: '가볍게 대화부터', emoji: '☕' },
};
export const MBTI_LIST = ['ISTJ', 'ISFJ', 'INFJ', 'INTJ', 'ISTP', 'ISFP', 'INFP', 'INTP', 'ESTP', 'ESFP', 'ENFP', 'ENTP', 'ESTJ', 'ESFJ', 'ENFJ', 'ENTJ'];
export const DRINKING = ['안 마셔요', '가끔', '자주'];
export const SMOKING = ['비흡연', '가끔', '흡연'];
export const RELIGION = ['무교', '기독교', '천주교', '불교', '기타'];
export const EDUCATION = ['고등학교', '전문대', '대학교', '대학원'];
/** 비밀번호 규칙 — 8~20자 · 영문과 숫자 함께 (예시 계정의 1234 는 바꾸기 전까지만 허용) */
export function passwordProblem(pw: string): string | null {
  if (pw.length < 8 || pw.length > 20) return '8~20자로 적어 주세요';
  if (!/[A-Za-z]/.test(pw) || !/[0-9]/.test(pw)) return '영문과 숫자를 함께 써 주세요';
  return null;
}
/** 키 — 입력 범위 (cm) */
export const HEIGHT_RANGE = { min: 140, max: 210 };
export const PROFILE_PROMPTS = ['주말엔 보통', '이런 사람이 좋아요', '첫 만남은 이렇게', '요즘 빠져 있는 것', '나를 한마디로'];

/* ───────── 충전 (하트 · 랜덤 연결을 개수로 구매 · 가격은 예시 — 클라이언트 확인) ───────── */
/** 매일 무료로 주는 기본 사용량 — 작게 잡고, 더 쓰려면 충전 */
export const FREE_DAILY = { likes: DEFAULT_MATCH_SETTINGS.dailyLikes, random: DEFAULT_MATCH_SETTINGS.dailyRandom };

export interface Pack { id: string; kind: 'hearts' | 'random'; amount: number; price: number; tag?: string }
export const PACKS: Pack[] = [
  { id: 'H5', kind: 'hearts', amount: 5, price: 2500 },
  { id: 'H10', kind: 'hearts', amount: 10, price: 4500, tag: '인기' },
  { id: 'H30', kind: 'hearts', amount: 30, price: 11900, tag: '12% 할인' },
  { id: 'H50', kind: 'hearts', amount: 50, price: 17900, tag: '28% 할인' },
  { id: 'R3', kind: 'random', amount: 3, price: 1900 },
  { id: 'R10', kind: 'random', amount: 10, price: 4900, tag: '인기' },
  { id: 'R30', kind: 'random', amount: 30, price: 12900, tag: '32% 할인' },
];
export const PACK_KIND = { hearts: { name: '하트', unit: '개', emoji: '❤️', desc: '좋아요 1번에 하트 1개' }, random: { name: '랜덤 연결', unit: '회', emoji: '🎲', desc: '랜덤 연결 1번에 1회' } } as const;
export const won = (n: number) => (n === 0 ? '0원' : `${n.toLocaleString('ko-KR')}원`);

/* ───────── 가입 · 프로필 조건 ───────── */
export type AuthProvider = 'KAKAO' | 'NAVER' | 'GOOGLE' | 'APPLE' | 'ID';
export const AUTH_PROVIDERS: Record<AuthProvider, { name: string; bg: string; fg: string }> = {
  KAKAO: { name: '카카오', bg: '#FEE500', fg: '#191919' },
  NAVER: { name: '네이버', bg: '#03C75A', fg: '#FFFFFF' },
  GOOGLE: { name: '구글', bg: '#FFFFFF', fg: '#1F1F1F' },
  // iOS 는 다른 간편 로그인을 넣으면 애플 로그인도 함께 넣어야 한다 (스토어 심사)
  APPLE: { name: '애플', bg: '#000000', fg: '#FFFFFF' },
  ID: { name: '아이디', bg: '#FFFFFF', fg: '#1F1A1C' },
};

/** 자기소개 최소 글자 — 이보다 짧으면 매칭(탐색 · 좋아요 · OK · 랜덤)을 막는다 */
export const INTRO_MIN = 20;
/** 프로필 사진 — 3장 이상 있어야 매칭 · 최대 6장 */
export const PHOTO_MIN = 3;
export const PHOTO_MAX = 6;

/**
 * 프로필 점검 — ready=false 면 매칭 불가 (필수 : 자기소개 20자 · 사진 3장).
 * required 는 빠진 필수 항목, missing 은 권장까지 포함 (관심사 · 질문 답변 · 원하는 만남은 권장)
 */
export function profileCheck(m: Pick<Member, 'intro' | 'interests' | 'photos' | 'prompts' | 'lookingFor'> | undefined) {
  const introOk = !!m && m.intro.trim().length >= INTRO_MIN;
  const photoOk = !!m && m.photos.length >= PHOTO_MIN;
  const missing: string[] = [];
  if (!introOk) missing.push('자기소개');
  if (!photoOk) missing.push('사진 3장');
  if (m && m.interests.length < 3) missing.push('관심사 3개');
  if (m && !(m.prompts ?? []).some((p) => p.a.trim())) missing.push('질문 답변');
  if (m && !m.lookingFor) missing.push('원하는 만남');
  const total = 5;
  const required = missing.filter((x) => x === '자기소개' || x === '사진 3장');
  return { ready: introOk && photoOk, required, missing, percent: Math.round(((total - missing.length) / total) * 100) };
}

/* ───────── 외모 평가 · 점수 매칭 ───────── */
/** 가입 후 평가 기간 (시간) — 1~2일 */
export const REVIEW_HOURS = 48;
/** 평가 기간이 끝나도 이만큼 평가를 못 받았으면 기간을 늘린다 (본 개발) */
export const REVIEW_MIN_COUNT = 10;
export const SCORE_LABELS: Record<number, string> = { 1: '아쉬워요', 2: '보통 아래', 3: '보통', 4: '좋아요', 5: '최고예요' };
/** 점수 매칭 — 내 점수 ±SCORE_GAP 안의 사람을 먼저, 부족하면 넓힌다 */
export const SCORE_GAP = 1;
export const SCORE_GAP_STEPS = [1, 1.5, 5];

/** 평균 → 소수 1자리 */
export const avgScore = (scores: number[]) => (scores.length ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10 : undefined);

/**
 * 점수 매칭 순서 — 점수 차가 작을수록 · 겹치는 관심사가 많을수록 · 가까울수록 앞.
 * (점수 차 1점 = 관심사 2개 = 10km 정도의 무게 — 운영하며 조정)
 */
export function matchRank(myScore: number | undefined, my: string[], other: Pick<Member, 'score' | 'interests' | 'distanceKm'>) {
  const gap = myScore !== undefined && other.score !== undefined ? Math.abs(myScore - other.score) : 1;
  return gap * 10 - commonInterests(my, other.interests).length * 5 + other.distanceKm;
}
