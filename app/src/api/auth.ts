/**
 * 로그인 (예시) — 임시 계정 user1 · user2 (pw 1234) 만 받는다. 실제 인증이 아니다.
 * 백엔드를 붙이면 서버 로그인 API 로 바꾼다.
 */
import { DEMO_ACCOUNTS } from '@shared/mocks';

export function login(loginId: string, password: string): string | null {
  const acc = DEMO_ACCOUNTS.find((a) => a.role === 'USER' && a.loginId === loginId.trim() && a.password === password);
  return acc?.memberId ?? null;
}

export function memberIdOf(loginId: string): string | null {
  return DEMO_ACCOUNTS.find((a) => a.role === 'USER' && a.loginId === loginId)?.memberId ?? null;
}
