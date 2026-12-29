/**
 * 이용 정지 (예시) — 관리자 웹이 남긴 회원 상태(shared/safety)를 읽는다.
 * 웹은 localStorage 를 바로 읽고, 관리자가 바꾸면 storage 이벤트 + 3초마다 다시 읽는다 (열려 있는 앱도 바로 정지 화면으로).
 * 본 개발: 서버가 요청마다 상태를 확인 — 정지면 4005 · 영구 정지면 토큰을 지워 로그인 화면으로.
 */
import { useEffect } from 'react';
import { create } from 'zustand';
import type { Member, MemberStatus } from '@shared/types';
import { SANCTIONS_STORAGE_KEY, effectiveStatus, readSanctionsFromStorage, type MemberSanctionState, type SanctionsSnapshot } from '@shared/safety';
import { MOCK_MEMBERS } from '@shared/mocks';
import { isWeb, onExternalChange } from './storage';

interface SanctionState {
  snap: SanctionsSnapshot | null;
  reload: () => void;
}

const read = () => (isWeb ? readSanctionsFromStorage() : null);

export const useSanctions = create<SanctionState>((set, get) => ({
  snap: read(),
  reload: () => {
    const next = read();
    if (JSON.stringify(next) !== JSON.stringify(get().snap)) set({ snap: next });
  },
}));

/** 관리자 값까지 합친 지금 상태 (기간 끝난 정지는 ACTIVE) */
export function statusOf(m: Pick<Member, 'id' | 'status'>): MemberStatus {
  return effectiveStatus(m.status, useSanctions.getState().snap?.members[m.id]);
}

export function sanctionOf(id: string): MemberSanctionState | undefined {
  return useSanctions.getState().snap?.members[id];
}

/** 회원 휴대폰 키 — 예전에 저장된 예시 회원은 shared/mocks 값으로 */
export function phoneKeyOf(m: Member): string | undefined {
  return m.phoneKey ?? MOCK_MEMBERS.find((x) => x.id === m.id)?.phoneKey;
}

/** 영구 정지된 번호인가 — 관리자 목록 + 이 기기의 영구 정지 회원 */
export function isBannedPhone(key: string, members: Member[]): boolean {
  if (useSanctions.getState().snap?.bannedPhones.includes(key)) return true;
  return members.some((m) => phoneKeyOf(m) === key && statusOf(m) === 'BANNED');
}

/** 앱 맨 위에서 한 번 — 관리자 변경을 따라 읽는다 */
export function useSanctionSync() {
  const reload = useSanctions((s) => s.reload);
  useEffect(() => {
    const off = onExternalChange(SANCTIONS_STORAGE_KEY, reload);
    const t = setInterval(reload, 3000);
    return () => { off(); clearInterval(t); };
  }, [reload]);
}
