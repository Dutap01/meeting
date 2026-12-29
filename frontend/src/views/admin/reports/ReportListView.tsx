/** 신고 목록 — 미처리 먼저 · 사유 필터 */
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import type { ReportReason, ReportStatus } from '@shared/types';
import { REPORT_REASONS, REPORT_STATUS, SANCTION_LEVELS } from '@shared/constants';
import { useAdminStore, memberOf } from '@/stores/useAdminStore';
import { Avatar } from '@/components/ui/Avatar';
import { ReportStatusBadge } from '@/components/ui/Badges';
import { fromNow } from '@/utils/format';

export default function ReportListView() {
  const { reports, members } = useAdminStore();
  const navigate = useNavigate();
  const [st, setSt] = useState<ReportStatus | 'ALL'>('PENDING');
  const [reason, setReason] = useState<ReportReason | 'ALL'>('ALL');

  const rows = useMemo(
    () =>
      reports
        .filter((r) => (st === 'ALL' || r.status === st) && (reason === 'ALL' || r.reason === reason))
        .sort((a, b) => (a.status === 'PENDING' ? 0 : 1) - (b.status === 'PENDING' ? 0 : 1) || b.createdAt.localeCompare(a.createdAt)),
    [reports, st, reason],
  );

  return (
    <>
      <div className="mt-page-head">
        <div><h1>신고 처리</h1><p>신고 사유와 근거를 보고 조치해요. 처리 목표는 접수 후 24시간 안이에요.</p></div>
      </div>
      <div className="mt-toolbar">
        <div className="mt-tabs">
          {(['PENDING', 'RESOLVED', 'DISMISSED', 'ALL'] as const).map((x) => (
            <button key={x} className={st === x ? 'is-on' : ''} onClick={() => setSt(x)}>
              {x === 'ALL' ? '전체' : REPORT_STATUS[x]} <span className="mt-muted mt-num">{x === 'ALL' ? reports.length : reports.filter((r) => r.status === x).length}</span>
            </button>
          ))}
        </div>
        <select className="mt-select" value={reason} onChange={(e) => setReason(e.target.value as ReportReason | 'ALL')} aria-label="신고 사유">
          <option value="ALL">모든 사유</option>
          {Object.entries(REPORT_REASONS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      <div className="mt-card">
        <table className="mt-table">
          <thead><tr><th>신고 대상</th><th>사유</th><th>내용</th><th>신고한 사람</th><th>상태</th><th>조치</th><th>접수</th></tr></thead>
          <tbody>
            {rows.map((r) => {
              const t = memberOf(members, r.targetId);
              const rp = memberOf(members, r.reporterId);
              return (
                <tr key={r.id} className="is-click" onClick={() => navigate(`/admin/reports/${r.id}`)}>
                  <td><span className="mt-who"><Avatar photo={t?.photos[0]} /><span><b>{t?.nickname ?? '-'}</b><small>받은 신고 {t?.reportCount ?? 0}건</small></span></span></td>
                  <td><b>{REPORT_REASONS[r.reason]}</b></td>
                  <td className="mt-sub mt-table__desc">{r.detail}</td>
                  <td>{rp?.nickname ?? '-'}{r.id.startsWith('app-') && <span className="mt-badge mt-badge--info mt-ml-1">앱에서 방금</span>}</td>
                  <td><ReportStatusBadge status={r.status} /></td>
                  <td className="mt-sub">{r.action ? (r.action === 'NONE' ? '조치 없음' : SANCTION_LEVELS[r.action].label) : '-'}</td>
                  <td className="mt-sub">{fromNow(r.createdAt)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {rows.length === 0 && <div className="mt-empty">해당하는 신고가 없어요.</div>}
      </div>
    </>
  );
}
