/** 대시보드 — 오늘 처리할 일 · 오늘 숫자 · 최근 14일 · 미처리 신고 */
import { Link } from 'react-router';
import { MOCK_DAILY_STATS } from '@shared/mocks';
import { REPORT_REASONS } from '@shared/constants';
import { useAdminStore, memberOf } from '@/stores/useAdminStore';
import { BarChart } from '@/components/ui/BarChart';
import { Avatar } from '@/components/ui/Avatar';
import { AdminTodo } from '@/components/admin/AdminTodo';
import { fromNow, num } from '@/utils/format';

export default function DashboardView() {
  const { members, matches, reports } = useAdminStore();
  const today = MOCK_DAILY_STATS[MOCK_DAILY_STATS.length - 1];
  const yesterday = MOCK_DAILY_STATS[MOCK_DAILY_STATS.length - 2];
  const pending = reports.filter((r) => r.status === 'PENDING');
  const online = members.filter((m) => m.online && m.status === 'ACTIVE').length;
  const delta = (a: number, b: number) => (a >= b ? `▲ ${num(a - b)} 어제보다` : `▼ ${num(b - a)} 어제보다`);

  return (
    <>
      <div className="mt-page-head">
        <div>
          <h1>대시보드</h1>
          <p>오늘 서비스 상황을 한눈에 봐요.</p>
        </div>
      </div>
      <div className="mt-note">ⓘ 프로토타입 — 숫자는 모두 예시 데이터예요.</div>

      <AdminTodo />

      <div className="mt-grid mt-grid--4 mt-grid--gap">
        <div className="mt-card mt-stat"><div className="mt-stat__label">오늘 가입</div><div className="mt-stat__value mt-num">{num(today.signups)}</div><div className="mt-stat__delta mt-sub">{delta(today.signups, yesterday.signups)}</div></div>
        <div className="mt-card mt-stat"><div className="mt-stat__label">오늘 매칭</div><div className="mt-stat__value mt-num">{num(today.matches)}</div><div className="mt-stat__delta mt-sub">{delta(today.matches, yesterday.matches)}</div></div>
        <div className="mt-card mt-stat"><div className="mt-stat__label">지금 접속 중</div><div className="mt-stat__value mt-num">{num(online)}</div><div className="mt-stat__delta mt-sub">전체 회원 {num(members.length)}명</div></div>
        <Link to="/admin/reports" className="mt-card mt-stat is-hot"><div className="mt-stat__label">미처리 신고</div><div className="mt-stat__value mt-num">{pending.length}</div><div className="mt-stat__delta mt-sub">처리 목표 24시간 안 →</div></Link>
      </div>

      <div className="mt-grid mt-grid--main">
        <div className="mt-card mt-section">
          <div className="mt-section__title"><h2>최근 14일</h2><span className="mt-muted">대화 중인 방 {matches.filter((m) => m.status === 'ACTIVE').length}개</span></div>
          <BarChart rows={MOCK_DAILY_STATS.map((d) => ({ date: d.date, a: d.signups, b: d.matches }))} aLabel="가입" bLabel="매칭" />
        </div>
        <div className="mt-card mt-section">
          <div className="mt-section__title"><h2>먼저 볼 신고</h2><Link to="/admin/reports" className="mt-sub">전체 →</Link></div>
          {pending.length === 0 && <div className="mt-empty">미처리 신고가 없어요</div>}
          <div className="mt-timeline">
            {pending.slice(0, 5).map((r) => {
              const t = memberOf(members, r.targetId);
              return (
                <Link key={r.id} to={`/admin/reports/${r.id}`} className="mt-who mt-who--between">
                  <span className="mt-who">
                    <Avatar photo={t?.photos[0]} />
                    <span><b>{t?.nickname ?? '알 수 없음'}</b><small>{REPORT_REASONS[r.reason]}</small></span>
                  </span>
                  <span className="mt-muted mt-small">{fromNow(r.createdAt)}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}
