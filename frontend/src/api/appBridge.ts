/**
 * 앱 ↔ 관리자 연결 (예시) — 백엔드가 없어서, 같은 주소(1001)에서 도는 앱(Expo 웹)이
 * 브라우저 저장소에 남긴 회원(앱 가입 · 프로필 변경) · 신고를 관리자 화면이 읽는다. 백엔드를 붙이면 /api 호출로 바꾼다.
 */
import { useEffect } from 'react';
import type { Member, Report } from '@shared/types';
import { SITE } from '@/config/site';
import { useAdminStore } from '@/stores/useAdminStore';

function readAppReports(): Report[] {
  try {
    const raw = localStorage.getItem(SITE.appStorageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    const reports = parsed?.state?.reports ?? parsed?.reports;
    return Array.isArray(reports) ? reports : [];
  } catch {
    return [];
  }
}

/** 앱 회원 (앱에서 가입한 회원 포함) — 프로필 수정분(profilePatch)까지 합쳐서 */
function readAppMembers(): Member[] {
  try {
    const raw = localStorage.getItem(SITE.appStorageKey);
    const st = raw ? JSON.parse(raw)?.state : null;
    if (!st || !Array.isArray(st.members)) return [];
    const patch: Record<string, Partial<Member>> = st.profilePatch ?? {};
    return (st.members as Member[]).map((m) => (patch[m.id] ? { ...m, ...patch[m.id] } : m));
  } catch {
    return [];
  }
}

export function useAppBridge() {
  const mergeReports = useAdminStore((s) => s.mergeAppReports);
  const mergeMembers = useAdminStore((s) => s.mergeAppMembers);
  useEffect(() => {
    const merge = () => { mergeMembers(readAppMembers()); mergeReports(readAppReports()); };
    merge();
    const onStorage = (e: StorageEvent) => {
      if (e.key === SITE.appStorageKey) merge();
    };
    window.addEventListener('storage', onStorage);
    const timer = window.setInterval(merge, 3000);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.clearInterval(timer);
    };
  }, [mergeReports, mergeMembers]);
}
