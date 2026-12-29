/**
 * 공지 · 상담 답변 읽기 — 관리자 웹이 저장한 것(shared/support). 웹은 localStorage 를 바로 읽고
 * 관리자가 바꾸면 storage 이벤트로 다시 읽는다. 앱(폰)은 예시 공지 · 답변 없음 — 본 개발은 서버.
 */
import { useEffect, useMemo, useState } from 'react';
import { MOCK_NOTICES } from '@shared/mocks';
import { ANSWERS_STORAGE_KEY, NOTICES_STORAGE_KEY, OPS_STORAGE_KEY, readAnswersFromStorage, readNoticesFromStorage, readOpsFromStorage, sortNotices, withAnswers, type AnswerMap, type Notice, type OpsNotice } from '@shared/support';
import { useData } from '@/stores/useDataStore';
import { isWeb, onExternalChange } from './storage';

function useStored<T>(key: string, read: () => T): T {
  const [v, setV] = useState<T>(read);
  useEffect(() => onExternalChange(key, () => setV(read())), [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return v;
}

export function useNotices(): Notice[] {
  return sortNotices(useStored(NOTICES_STORAGE_KEY, () => (isWeb ? readNoticesFromStorage() : MOCK_NOTICES)));
}

export function useAnswers(): AnswerMap {
  return useStored(ANSWERS_STORAGE_KEY, () => (isWeb ? readAnswersFromStorage() : {}));
}

/** 내 문의 (답변 합침) */
export function useMyInquiries(me: string) {
  const inquiries = useData((s) => s.inquiries);
  const answers = useAnswers();
  return withAnswers(inquiries.filter((x) => x.memberId === me), answers);
}

/** 나에게 온 운영팀 안내 (관리자가 신고 건에서 보냄) — 최신순 */
export function useMyOps(me: string | null): OpsNotice[] {
  const all = useStored(OPS_STORAGE_KEY, () => (isWeb ? readOpsFromStorage() : []));
  return useMemo(() => (me ? all.filter((o) => o.to.includes(me)).sort((a, b) => b.at.localeCompare(a.at)) : []), [all, me]);
}
