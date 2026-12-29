/**
 * 공통 타입 — app(Expo) · frontend(관리자 웹)가 같이 쓴다.
 * 프로토타입은 백엔드 없이 예시(mock) 데이터로 돈다. 서버를 붙이면 API 응답도 이 모양을 따른다.
 */

export type Gender = 'M' | 'F';
export type MemberStatus = 'ACTIVE' | 'SUSPENDED' | 'BANNED' | 'WITHDRAWN';
export type Role = 'USER' | 'ADMIN';

/** 프로필 사진 — 프로토타입은 실제 사진 대신 색 그라데이션 + 이니셜로 그린다 */
export interface Photo {
  id: string;
  /** 그라데이션 시작 · 끝 색 */
  colors: [string, string];
  /** 사진 위에 보일 큰 글자 (이니셜 · 이모지) */
  label: string;
}

/** 원하는 만남 */
export type LookingFor = 'SERIOUS' | 'FRIEND_FIRST' | 'CASUAL';

/** 프로필 질문 답변 — 「주말엔 보통」 같은 질문에 짧게 답한다 */
export interface ProfilePrompt {
  q: string;
  a: string;
}

export interface Member {
  id: string;
  loginId?: string;
  nickname: string;
  gender: Gender;
  /** 만 나이 */
  age: number;
  region: string;
  /** 나와의 거리 (km) — 예시 값. 상대에게는 구간으로만 보인다 */
  distanceKm: number;
  intro: string;
  /** 관심사 id 목록 (constants/INTERESTS) */
  interests: string[];
  photos: Photo[];
  job?: string;
  heightCm?: number;
  /** 학력 · MBTI · 음주 · 흡연 · 종교 — 모두 선택 입력 */
  education?: string;
  mbti?: string;
  drinking?: string;
  smoking?: string;
  religion?: string;
  lookingFor?: LookingFor;
  prompts?: ProfilePrompt[];
  /** 외모 평가 점수 1~5 (이성들의 평균 · 소수 1자리) — 본인 · 관리자만 보고, 매칭 순서에 쓴다 */
  score?: number;
  /** 받은 평가 수 */
  scoreCount?: number;
  /** 평가 기간 끝 (가입 후 48시간) — 이 전엔 매칭되지 않고 이성들의 평가를 받는다 */
  reviewUntil?: string;
  /** 인증 — 휴대폰(본인) · 사진(얼굴 대조) */
  verified?: { phone: boolean; photo: boolean };
  /** 휴대폰 키 (번호 해시 · shared/safety phoneKey) — 한 번호 한 계정 · 영구 정지 번호 재가입 막기. 번호 자체는 저장하지 않는다 */
  phoneKey?: string;
  /** 휴대폰 끝 4자리 — 관리자 화면 표시용 */
  phoneTail?: string;
  status: MemberStatus;
  joinedAt: string;
  lastActiveAt: string;
  online: boolean;
  reportCount: number;
}

/** 좋아요 요청 — 보낸 사람이 하트를 누르면 PENDING, 받은 사람이 OK 해야 대화방이 열린다 */
/** CANCELED — 보낸 사람이 취소 (쓴 하트는 돌려주지 않음) */
export type LikeStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'CANCELED';
export interface LikeRequest {
  id: string;
  from: string;
  to: string;
  createdAt: string;
  status: LikeStatus;
  respondedAt?: string;
  /** 어디서 보냈나 — 근처 탐색(하트) · 랜덤 연결. OK 되면 이 종류의 대화방이 열린다 */
  via?: MatchType;
}

/** 구독 — 무료 · 플러스 · 프리미엄 (가격은 예시) */

export type MatchType = 'NEARBY' | 'RANDOM';
export type MatchStatus = 'ACTIVE' | 'LEFT' | 'CLOSED_BY_ADMIN';

export interface Match {
  id: string;
  type: MatchType;
  memberIds: [string, string];
  createdAt: string;
  status: MatchStatus;
  /** 나간 사람 */
  leftBy?: string;
  messageCount: number;
  lastMessageAt?: string;
}

export type MessageKind = 'TEXT' | 'IMAGE' | 'VIDEO' | 'SYSTEM';

export interface Message {
  id: string;
  roomId: string;
  senderId: string;
  kind: MessageKind;
  text?: string;
  /** 사진 · 동영상 — 프로토타입은 그라데이션으로 그린다 */
  media?: { colors: [string, string]; label: string; durationSec?: number };
  sentAt: string;
  /** 상대가 읽었나 (1:1 — 「1」 표시) */
  read: boolean;
}

export type ReportReason =
  | 'SEXUAL'
  | 'ABUSE'
  | 'SCAM'
  | 'IMPERSONATION'
  | 'MINOR'
  | 'ETC';

export type ReportStatus = 'PENDING' | 'RESOLVED' | 'DISMISSED';

export type SanctionLevel = 'WARNING' | 'SUSPEND_7' | 'SUSPEND_30' | 'BAN';

export interface Report {
  id: string;
  reporterId: string;
  targetId: string;
  roomId?: string;
  reason: ReportReason;
  detail: string;
  /** 신고 시점 앞뒤로 첨부된 메시지 (운영자는 신고 건만 열람) */
  evidence: Message[];
  createdAt: string;
  status: ReportStatus;
  action?: SanctionLevel | 'NONE';
  memo?: string;
  handledBy?: string;
  handledAt?: string;
}

export interface Sanction {
  id: string;
  memberId: string;
  level: SanctionLevel;
  reason: string;
  reportId?: string;
  createdAt: string;
  until?: string;
  by: string;
}

/** 임시 로그인 계정 (예시 전용 — 운영에 쓰지 않는다) */
export interface DemoAccount {
  loginId: string;
  password: string;
  role: Role;
  memberId?: string;
  name: string;
}

export interface MatchSettings {
  maxDistanceKm: number;
  autoExpandKm: number;
  dailyLikes: number;
  dailyRandom: number;
  randomAcceptSec: number;
  ageMin: number;
  /** 서로 다른 회원 이만큼에게 신고받으면 자동 영구 정지 (0 = 끔 · 반려된 신고는 빼고 셈) */
  autoBanReports?: number;
}

/** 외모 평가 한 건 — 가입 후 평가 기간 동안 이성 회원이 1~5 점을 준다 */
export interface Rating {
  target: string;
  rater: string;
  score: 1 | 2 | 3 | 4 | 5;
  at: string;
}
