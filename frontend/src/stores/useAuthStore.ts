/**
 * 관리자 로그인 — 임시 계정(admin / 1234)만 받는다. 예시 전용이며 실제 인증이 아니다.
 * 백엔드를 붙이면 api 호출로 바꾼다.
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DEMO_ACCOUNTS } from '@shared/mocks';

interface AuthState {
  adminName: string | null;
  login: (id: string, pw: string) => boolean;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      adminName: null,
      login: (id, pw) => {
        const acc = DEMO_ACCOUNTS.find((a) => a.role === 'ADMIN' && a.loginId === id && a.password === pw);
        if (!acc) return false;
        set({ adminName: acc.name });
        return true;
      },
      logout: () => set({ adminName: null }),
    }),
    { name: 'meeting-admin-auth' },
  ),
);
