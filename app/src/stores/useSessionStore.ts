/**
 * 로그인 세션 — 화면(기기)마다 따로. 저장하지 않는다 (시연 홈의 두 화면이 서로 다른 계정이어야 해서).
 */
import { create } from 'zustand';
import { specLaunch } from '@/lib/spec';

interface SessionState {
  memberId: string | null;
  setMember: (id: string | null) => void;
  /** 방금 가입했으면 true — 홈이 자기소개 쓰기 화면으로 바로 보낸다 */
  justSignedUp: boolean;
  setJustSignedUp: (v: boolean) => void;
}

export const useSession = create<SessionState>((set) => ({
  // 화면명세서에서 연 화면이면 그 계정으로 바로 (spec 주소일 때만)
  memberId: specLaunch?.memberId ?? null,
  setMember: (memberId) => set({ memberId }),
  justSignedUp: false,
  setJustSignedUp: (justSignedUp) => set({ justSignedUp }),
}));
