/**
 * 이용 정지 공유 (예시) — 관리자 웹이 회원 상태 · 최근 제재 · 영구 정지된 번호를 브라우저 저장소에 남기면
 * 앱(같은 주소의 웹 화면)이 읽어서 「이용 정지」 화면을 띄우고, 영구 정지된 번호로는 다시 가입하지 못하게 한다.
 * 본 개발: 서버가 로그인 · 요청마다 상태를 확인 (AuthService · AppAuthInterceptor) · 가입 때 휴대폰 해시로 막는다.
 */
import type { MemberStatus, SanctionLevel } from '../types';

export const SANCTIONS_STORAGE_KEY = 'meeting-sanctions-v1';

/** 회원 한 명의 상태 — 관리자 값 */
export interface MemberSanctionState {
  status: MemberStatus;
  /** 가장 최근 제재 (경고 제외) */
  level?: SanctionLevel;
  /** 정지가 풀리는 때 (영구 정지면 없음) */
  until?: string;
  at?: string;
}

export interface SanctionsSnapshot {
  /** 관리자가 아는 모든 회원의 상태 — 해제(ACTIVE)도 여기로 앱에 전해진다 */
  members: Record<string, MemberSanctionState>;
  /** 영구 정지된 회원의 휴대폰 키 — 다시 가입 막기 */
  bannedPhones: string[];
  savedAt: string;
}

export function readSanctionsFromStorage(): SanctionsSnapshot | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(SANCTIONS_STORAGE_KEY);
    const v = raw ? JSON.parse(raw) : null;
    return v && typeof v === 'object' && v.members ? (v as SanctionsSnapshot) : null;
  } catch {
    return null;
  }
}

export function writeSanctionsToStorage(s: SanctionsSnapshot) {
  try {
    if (typeof localStorage === 'undefined') return;
    const next = JSON.stringify(s);
    const prev = localStorage.getItem(SANCTIONS_STORAGE_KEY);
    // savedAt 만 다르면 다시 쓰지 않는다 (storage 이벤트 줄이기)
    if (prev && JSON.stringify({ ...JSON.parse(prev), savedAt: '' }) === JSON.stringify({ ...s, savedAt: '' })) return;
    localStorage.setItem(SANCTIONS_STORAGE_KEY, next);
  } catch {
    /* 저장소를 못 쓰면 앱은 자기 값으로 돈다 */
  }
}

/** 지금 실제 상태 — 기간이 끝난 정지는 ACTIVE */
export function effectiveStatus(base: MemberStatus, s?: MemberSanctionState, now: number = Date.now()): MemberStatus {
  const st = s?.status ?? base;
  if (st === 'SUSPENDED' && s?.until && new Date(s.until).getTime() <= now) return 'ACTIVE';
  return st;
}

/** 휴대폰 번호 → 숫자만 (010 · 011 · 016~019 로 시작하는 10~11자리) · 아니면 null */
export function normalizePhone(input: string): string | null {
  const d = input.replace(/\D/g, '');
  return /^01[016789]\d{7,8}$/.test(d) ? d : null;
}

/**
 * 휴대폰 키 — 저장소에 번호를 그대로 두지 않으려고 쓰는 예시 해시 (FNV-1a 32bit).
 * 본 개발: 서버가 SHA-256 해시로 저장 (MEMBERS.PHONE_HASH) — 이 값은 서버로 보내지 않는다.
 */
export function phoneKey(digits: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < digits.length; i++) {
    h ^= digits.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return `p${h.toString(16).padStart(8, '0')}`;
}

/** 화면 표시용 — 010-****-1234 */
export function maskPhone(digits: string): string {
  return `${digits.slice(0, 3)}-****-${digits.slice(-4)}`;
}

/** 이용 정지 화면 문구 */
export function suspensionText(status: MemberStatus, until?: string): { title: string; period: string } {
  if (status === 'BANNED') return { title: '영구 정지된 계정이에요', period: '영구 정지 · 이 휴대폰 번호로는 다시 가입할 수 없어요' };
  if (!until) return { title: '이용이 정지된 계정이에요', period: '정지 기간은 고객센터로 문의해 주세요' };
  const d = new Date(until);
  const left = Math.max(1, Math.ceil((d.getTime() - Date.now()) / 86400000));
  const p = (n: number) => String(n).padStart(2, '0');
  return { title: '이용이 정지된 계정이에요', period: `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())} 까지 · ${left}일 남음` };
}
