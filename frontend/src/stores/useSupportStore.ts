/**
 * 고객센터 (관리자) — 공지사항 · 1:1 문의 답변. shared/support 의 저장 칸에 따로 저장한다.
 * 문의 자체는 앱 저장소(meeting-app-v1 의 inquiries)를 읽기만 하고, 답변은 ANSWERS 칸에 — 앱이 합쳐 읽는다.
 * 신고 건의 운영팀 안내 · 신고된 대화 열람 기록은 OPS 칸 — 앱이 알림 · 대화방에 보여 준다.
 * 본 개발에서는 /api/admin/notices · /api/admin/inquiries · /api/admin/reports/{id}/ops-notice 로.
 */
import { useEffect, useState } from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { MOCK_NOTICES, MOCK_NOW, type InquiryCategory } from '@shared/mocks';

/** 예시 데이터의 「지금」 과 맞춘 현재 시각 (앱 nowIso 와 같은 규칙) */
const nowIso = () => new Date(Math.max(Date.now(), new Date(MOCK_NOW).getTime())).toISOString();
import { ANSWERS_STORAGE_KEY, NOTICES_STORAGE_KEY, OPS_STORAGE_KEY, type AnswerMap, type Notice, type OpsNotice, type OpsViewMap } from '@shared/support';
import { SITE } from '@/config/site';

interface NoticeState {
  notices: Notice[];
  saveNotice: (n: Notice) => void;
  removeNotice: (id: string) => void;
  resetNotices: () => void;
}
export const useNoticeStore = create<NoticeState>()(
  persist(
    (set) => ({
      notices: MOCK_NOTICES,
      saveNotice: (n) => set((s) => ({ notices: s.notices.some((x) => x.id === n.id) ? s.notices.map((x) => (x.id === n.id ? n : x)) : [n, ...s.notices] })),
      removeNotice: (id) => set((s) => ({ notices: s.notices.filter((x) => x.id !== id) })),
      resetNotices: () => set({ notices: MOCK_NOTICES.map((n) => ({ ...n })) }),
    }),
    { name: NOTICES_STORAGE_KEY, partialize: (s) => ({ notices: s.notices }) },
  ),
);

interface AnswerState {
  answers: AnswerMap;
  answer: (inquiryId: string, text: string, by: string) => void;
}
export const useAnswerStore = create<AnswerState>()(
  persist(
    (set) => ({
      answers: {},
      answer: (id, text, by) => set((s) => ({ answers: { ...s.answers, [id]: { answer: text, answeredAt: nowIso(), by } } })),
    }),
    { name: ANSWERS_STORAGE_KEY, partialize: (s) => ({ answers: s.answers }) },
  ),
);

interface OpsState {
  ops: OpsNotice[];
  views: OpsViewMap;
  /** 운영팀 안내 보내기 — 앱이 알림(받는 사람) · 대화방(두 사람 모두일 때)에 보여 준다 */
  sendOps: (n: Omit<OpsNotice, 'id' | 'at'>) => void;
  /** 신고된 대화 열람 기록 (본 개발: ADMIN_AUDIT REPORT_VIEW) */
  logView: (reportId: string, by: string) => void;
}
export const useOpsStore = create<OpsState>()(
  persist(
    (set) => ({
      ops: [],
      views: {},
      sendOps: (n) => set((s) => ({ ops: [{ ...n, id: `ops-${Date.now().toString(36)}`, at: nowIso() }, ...s.ops] })),
      logView: (reportId, by) => set((s) => ({ views: { ...s.views, [reportId]: [{ by, at: nowIso() }, ...(s.views[reportId] ?? [])] } })),
    }),
    { name: OPS_STORAGE_KEY, partialize: (s) => ({ ops: s.ops, views: s.views }) },
  ),
);

/** 앱 사용자가 남긴 문의 (앱 저장소에서 읽음) */
export interface AppInquiry { id: string; memberId: string; category: InquiryCategory; title: string; body: string; at: string; status: 'WAIT' | 'DONE' }

function readAppInquiries(): AppInquiry[] {
  try {
    const raw = localStorage.getItem(SITE.appStorageKey);
    const list = raw ? JSON.parse(raw)?.state?.inquiries : null;
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

/** 앱 문의 — 앱이 저장하면(storage 이벤트) · 3초마다 다시 읽는다 */
export function useAppInquiries(): AppInquiry[] {
  const [list, setList] = useState<AppInquiry[]>(readAppInquiries);
  useEffect(() => {
    const re = () => setList((prev) => { const next = readAppInquiries(); return JSON.stringify(next) === JSON.stringify(prev) ? prev : next; });
    const onStorage = (e: StorageEvent) => { if (e.key === SITE.appStorageKey) re(); };
    window.addEventListener('storage', onStorage);
    const t = window.setInterval(re, 3000);
    return () => { window.removeEventListener('storage', onStorage); window.clearInterval(t); };
  }, []);
  return list;
}
