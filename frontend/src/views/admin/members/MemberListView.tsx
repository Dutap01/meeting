/** 회원 목록 — 검색 · 상태 필터 */
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import type { MemberStatus } from '@shared/types';
import { MEMBER_STATUS } from '@shared/constants';
import { useAdminStore } from '@/stores/useAdminStore';
import { Avatar } from '@/components/ui/Avatar';
import { MemberStatusBadge } from '@/components/ui/Badges';
import { fmtDate, fromNow } from '@/utils/format';

const FILTERS: (MemberStatus | 'ALL')[] = ['ALL', 'ACTIVE', 'SUSPENDED', 'BANNED'];

export default function MemberListView() {
  const members = useAdminStore((s) => s.members);
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [f, setF] = useState<MemberStatus | 'ALL'>('ALL');

  const rows = useMemo(
    () =>
      members.filter(
        (m) => (f === 'ALL' || m.status === f) && (!q || m.nickname.includes(q) || m.region.includes(q) || m.id.includes(q) || m.loginId?.includes(q)),
      ),
    [members, q, f],
  );

  return (
    <>
      <div className="mt-page-head">
        <div><h1>회원 관리</h1><p>회원을 찾아 상세 · 신고 이력 · 제재를 확인해요.</p></div>
      </div>
      <div className="mt-toolbar">
        <input className="mt-input" placeholder="닉네임 · 지역 · 아이디 검색" value={q} onChange={(e) => setQ(e.target.value)} aria-label="회원 검색" />
        <div className="mt-tabs" role="tablist">
          {FILTERS.map((x) => (
            <button key={x} className={f === x ? 'is-on' : ''} onClick={() => setF(x)} role="tab" aria-selected={f === x}>
              {x === 'ALL' ? '전체' : MEMBER_STATUS[x]} <span className="mt-muted mt-num">{x === 'ALL' ? members.length : members.filter((m) => m.status === x).length}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="mt-card">
        <table className="mt-table">
          <thead>
            <tr><th>회원</th><th>성별 · 나이</th><th>지역</th><th>상태</th><th>받은 신고</th><th>가입일</th><th>마지막 접속</th></tr>
          </thead>
          <tbody>
            {rows.map((m) => (
              <tr key={m.id} className="is-click" onClick={() => navigate(`/admin/members/${m.id}`)}>
                <td><span className="mt-who"><Avatar photo={m.photos[0]} /><span><b>{m.nickname}</b>{m.id.startsWith('m-new') && <span className="mt-badge mt-badge--success mt-ml-1">앱 가입</span>}{m.loginId && <span className="mt-badge mt-badge--primary mt-ml-1">{m.loginId}</span>}<small>{m.id}</small></span></span></td>
                <td>{m.gender === 'F' ? '여' : '남'} · {m.age}</td>
                <td>{m.region}</td>
                <td><MemberStatusBadge status={m.status} /></td>
                <td className="mt-num">{m.reportCount > 0 ? <span className="mt-badge mt-badge--danger">{m.reportCount}건</span> : <span className="mt-muted">0</span>}</td>
                <td className="mt-num">{fmtDate(m.joinedAt)}</td>
                <td><span className="mt-sub">{fromNow(m.lastActiveAt)}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <div className="mt-empty">조건에 맞는 회원이 없어요.</div>}
      </div>
    </>
  );
}
