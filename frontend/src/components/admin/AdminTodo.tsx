/**
 * 오늘 처리할 일 — 대시보드 맨 위. 관리자가 들어오자마자 할 일을 급한 순으로 보여 주고 누르면 그 화면으로 간다.
 *   급함 : 24시간 넘은 신고 · 미성년자 · 성적 신고 · 하루 넘게 답 못 한 문의
 *   할 일 : 미처리 신고 · 답변 대기 문의 · 금지어에 자주 걸린 회원 · 홈 배너 없음
 *   알림 : 곧 끝나는 이벤트 · 곧 풀리는 정지
 * 프로토타입은 브라우저 저장소(앱 · 관리자)를 읽는다. 본 개발: GET /api/admin/dashboard 의 todo
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { MOCK_NOW } from '@shared/mocks';
import { AUTO_BY, useAdminStore } from '@/stores/useAdminStore';
import { useAnswerStore, useAppInquiries } from '@/stores/useSupportStore';
import { useEventStore } from '@/stores/useEventStore';
import { Icon } from '@/components/ui/Icon';
import { SITE } from '@/config/site';
import { fromNow } from '@/utils/format';

type Level = 'urgent' | 'todo' | 'info';
interface Todo { key: string; level: Level; icon: string; title: string; sub: string; to: string; count?: number }

const HOUR = 3600_000;
/** 예시 데이터의 「지금」 과 맞춘 현재 시각 */
const now = () => Math.max(Date.now(), new Date(MOCK_NOW).getTime());
const LEVEL_LABEL: Record<Level, string> = { urgent: '급함', todo: '할 일', info: '확인' };
/** 금지어에 이만큼 넘게 막히면(7일) 확인 대상 */
const FILTER_ALERT = 3;

interface FilterLog { memberId: string; action: 'BLOCK' | 'MASK'; at: string }
function useAppFilterLogs(): FilterLog[] {
  const read = (): FilterLog[] => {
    try {
      const logs = JSON.parse(localStorage.getItem(SITE.appStorageKey) ?? 'null')?.state?.filterLogs;
      return Array.isArray(logs) ? logs : [];
    } catch {
      return [];
    }
  };
  const [logs, setLogs] = useState(read);
  useEffect(() => {
    const on = (e: StorageEvent) => { if (e.key === SITE.appStorageKey) setLogs(read()); };
    window.addEventListener('storage', on);
    return () => window.removeEventListener('storage', on);
  }, []);
  return logs;
}

export function AdminTodo() {
  const { reports, sanctions, members } = useAdminStore();
  const answers = useAnswerStore((s) => s.answers);
  const inquiries = useAppInquiries();
  const events = useEventStore((s) => s.events);
  const filterLogs = useAppFilterLogs();
  const t = now();
  const todos: Todo[] = [];

  // 신고
  const pending = reports.filter((r) => r.status === 'PENDING');
  const overdue = pending.filter((r) => t - new Date(r.createdAt).getTime() > 24 * HOUR);
  const serious = pending.filter((r) => r.reason === 'MINOR' || r.reason === 'SEXUAL');
  if (serious.length) todos.push({ key: 'rp-serious', level: 'urgent', icon: 'alert', count: serious.length, title: `미성년자 · 성적 신고 ${serious.length}건`, sub: '먼저 처리해 주세요 — 사실이면 바로 영구 정지', to: serious.length === 1 ? `/admin/reports/${serious[0].id}` : '/admin/reports' });
  if (overdue.length) todos.push({ key: 'rp-overdue', level: 'urgent', icon: 'alert', count: overdue.length, title: `24시간 넘은 신고 ${overdue.length}건`, sub: `처리 목표를 넘겼어요 · 가장 오래된 것 ${fromNow(overdue.map((r) => r.createdAt).sort()[0])}`, to: '/admin/reports' });
  const rest = pending.length - new Set([...overdue, ...serious].map((r) => r.id)).size;
  if (rest > 0) todos.push({ key: 'rp', level: 'todo', icon: 'shield', count: rest, title: `미처리 신고 ${rest}건`, sub: '처리 목표 접수 후 24시간 안', to: '/admin/reports' });

  // 자동 영구 정지 (최근 7일) — 잘못된 정지가 없는지 사람이 확인
  const autoBans = sanctions.filter((s) => s.by === AUTO_BY && t - new Date(s.createdAt).getTime() < 7 * 24 * HOUR);
  if (autoBans.length) {
    const names = autoBans.map((s) => members.find((m) => m.id === s.memberId)?.nickname ?? '회원').slice(0, 3).join(' · ');
    todos.push({ key: 'auto-ban', level: 'todo', icon: 'lock', count: autoBans.length, title: `자동 영구 정지 ${autoBans.length}명 확인`, sub: `${names} — 위반 확인 신고가 기준에 닿아 자동 정지 · 잘못됐으면 회원 상세에서 풀기`, to: autoBans.length === 1 ? `/admin/members/${autoBans[0].memberId}` : '/admin/members' });
  }

  // 1:1 문의
  const waiting = inquiries.filter((q) => !answers[q.id]).sort((a, b) => a.at.localeCompare(b.at));
  if (waiting.length) {
    const late = t - new Date(waiting[0].at).getTime() > 24 * HOUR;
    todos.push({ key: 'inq', level: late ? 'urgent' : 'todo', icon: 'headset', count: waiting.length, title: `1:1 문의 답변 대기 ${waiting.length}건`, sub: `가장 오래된 문의 ${fromNow(waiting[0].at)}${late ? ' · 하루가 지났어요' : ''}`, to: '/admin/inquiries' });
  }

  // 금지어에 자주 걸린 회원 (최근 7일 · 막힘)
  const byMember = new Map<string, number>();
  filterLogs.filter((l) => l.action === 'BLOCK' && t - new Date(l.at).getTime() < 7 * 24 * HOUR).forEach((l) => byMember.set(l.memberId, (byMember.get(l.memberId) ?? 0) + 1));
  const heavy = [...byMember.entries()].filter(([, n]) => n >= FILTER_ALERT);
  if (heavy.length) {
    const names = heavy.map(([id]) => members.find((m) => m.id === id)?.nickname ?? '회원').slice(0, 3).join(' · ');
    todos.push({ key: 'filter', level: 'todo', icon: 'lock', count: heavy.length, title: `금지어에 자주 걸린 회원 ${heavy.length}명`, sub: `${names} — 최근 7일 ${FILTER_ALERT}번 이상 막힘 · 대화 내용은 보이지 않아요`, to: '/admin/filter' });
  }

  // 홈 배너
  const today = new Date(t).toISOString().slice(0, 10);
  const live = events.filter((e) => e.active && (!e.startDate || e.startDate <= today) && (!e.endDate || e.endDate >= today));
  if (!live.length) todos.push({ key: 'ev-none', level: 'todo', icon: 'gift', title: '앱 홈에 보이는 배너가 없어요', sub: '이벤트 관리에서 배너를 켜 주세요', to: '/admin/events' });
  const ending = live.filter((e) => e.endDate && new Date(e.endDate).getTime() - t < 3 * 24 * HOUR);
  if (ending.length) todos.push({ key: 'ev-end', level: 'info', icon: 'gift', count: ending.length, title: `곧 끝나는 이벤트 ${ending.length}개`, sub: ending.map((e) => `${e.title} (~${e.endDate!.slice(5).replace('-', '/')})`).join(' · '), to: '/admin/events' });

  // 곧 풀리는 정지 (2일 안)
  const freeing = sanctions.filter((s) => s.until && new Date(s.until).getTime() > t && new Date(s.until).getTime() - t < 2 * 24 * HOUR);
  if (freeing.length) todos.push({ key: 'sanction', level: 'info', icon: 'user', count: freeing.length, title: `곧 정지가 풀리는 회원 ${freeing.length}명`, sub: '기간이 끝나면 자동으로 풀려요 · 다시 문제가 없었는지 확인', to: '/admin/members' });

  const order: Level[] = ['urgent', 'todo', 'info'];
  todos.sort((a, b) => order.indexOf(a.level) - order.indexOf(b.level));
  const urgent = todos.filter((x) => x.level === 'urgent').length;

  return (
    <section className="mt-card mt-section mt-todo" aria-label="오늘 처리할 일">
      <div className="mt-section__title">
        <h2>오늘 처리할 일 {todos.length > 0 && <span className="mt-todo__total">{todos.length}</span>}</h2>
        <span className="mt-muted">{urgent ? `급한 일 ${urgent}개부터` : todos.length ? '급한 일은 없어요' : ''}</span>
      </div>
      {todos.length === 0 ? (
        <div className="mt-empty">지금 처리할 일이 없어요.</div>
      ) : (
        <ul className="mt-todo__list">
          {todos.map((x) => (
            <li key={x.key}>
              <Link to={x.to} className={`mt-todo__item is-${x.level}`}>
                <span className="mt-todo__ic"><Icon name={x.icon} /></span>
                <span className="mt-todo__body"><b>{x.title}</b><small>{x.sub}</small></span>
                <span className={`mt-todo__tag is-${x.level}`}>{LEVEL_LABEL[x.level]}</span>
                <Icon name="arrow-right" className="mt-todo__go" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
