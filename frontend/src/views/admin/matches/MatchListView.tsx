/** 매칭 관리 — 매칭 · 대화방 목록 (종류 · 상태). 대화 내용은 보이지 않는다 (신고 건만 열람) */
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import type { MatchStatus, MatchType } from '@shared/types';
import { useAdminStore, memberOf } from '@/stores/useAdminStore';
import { Avatar } from '@/components/ui/Avatar';
import { MatchStatusBadge, MatchTypeBadge } from '@/components/ui/Badges';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { fmtDateTime, fromNow } from '@/utils/format';

export default function MatchListView() {
  const { matches, members, closeMatch } = useAdminStore();
  const toast = useToast((s) => s.show);
  const [type, setType] = useState<MatchType | 'ALL'>('ALL');
  const [status, setStatus] = useState<MatchStatus | 'ALL'>('ALL');
  const [closing, setClosing] = useState<string | null>(null);

  const rows = useMemo(() => matches.filter((m) => (type === 'ALL' || m.type === type) && (status === 'ALL' || m.status === status)), [matches, type, status]);
  const count = (t: MatchType) => matches.filter((m) => m.type === t).length;

  return (
    <>
      <div className="mt-page-head">
        <div><h1>매칭 관리</h1><p>근처 · 랜덤으로 이어진 대화방을 봐요. 대화 내용은 개인정보라 여기서 보이지 않아요.</p></div>
      </div>
      <div className="mt-grid mt-grid--4 mt-grid--gap">
        <div className="mt-card mt-stat"><div className="mt-stat__label">전체 매칭</div><div className="mt-stat__value mt-num">{matches.length}</div></div>
        <div className="mt-card mt-stat"><div className="mt-stat__label">근처 매칭</div><div className="mt-stat__value mt-num">{count('NEARBY')}</div></div>
        <div className="mt-card mt-stat"><div className="mt-stat__label">랜덤 매칭</div><div className="mt-stat__value mt-num">{count('RANDOM')}</div></div>
        <div className="mt-card mt-stat"><div className="mt-stat__label">대화 중</div><div className="mt-stat__value mt-num">{matches.filter((m) => m.status === 'ACTIVE').length}</div></div>
      </div>
      <div className="mt-toolbar">
        <div className="mt-tabs">
          {(['ALL', 'NEARBY', 'RANDOM'] as const).map((x) => <button key={x} className={type === x ? 'is-on' : ''} onClick={() => setType(x)}>{x === 'ALL' ? '전체' : x === 'NEARBY' ? '근처' : '랜덤'}</button>)}
        </div>
        <div className="mt-tabs">
          {(['ALL', 'ACTIVE', 'LEFT', 'CLOSED_BY_ADMIN'] as const).map((x) => <button key={x} className={status === x ? 'is-on' : ''} onClick={() => setStatus(x)}>{{ ALL: '모든 상태', ACTIVE: '대화 중', LEFT: '나감', CLOSED_BY_ADMIN: '운영자 종료' }[x]}</button>)}
        </div>
      </div>
      <div className="mt-card">
        <table className="mt-table">
          <thead><tr><th>대화방</th><th>회원 A</th><th>회원 B</th><th>종류</th><th>상태</th><th>메시지</th><th>마지막 대화</th><th>매칭 시각</th><th /></tr></thead>
          <tbody>
            {rows.map((m) => {
              const [a, b] = m.memberIds.map((id) => memberOf(members, id));
              return (
                <tr key={m.id}>
                  <td className="mt-muted">{m.id}</td>
                  {[a, b].map((x, i) => (
                    <td key={i}>{x ? <Link to={`/admin/members/${x.id}`} className="mt-who"><Avatar photo={x.photos[0]} size={30} /><span><b>{x.nickname}</b>{m.leftBy === x.id && <small>나감</small>}</span></Link> : '-'}</td>
                  ))}
                  <td><MatchTypeBadge type={m.type} /></td>
                  <td><MatchStatusBadge status={m.status} /></td>
                  <td className="mt-num">{m.messageCount}</td>
                  <td className="mt-sub">{fromNow(m.lastMessageAt)}</td>
                  <td className="mt-num mt-sub">{fmtDateTime(m.createdAt)}</td>
                  <td>{m.status === 'ACTIVE' && <button className="mt-btn mt-btn--sm" onClick={() => setClosing(m.id)}>대화방 종료</button>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {rows.length === 0 && <div className="mt-empty">조건에 맞는 매칭이 없어요.</div>}
      </div>
      {closing && (
        <Modal title="대화방을 종료할까요?" onClose={() => setClosing(null)}
          footer={<><button className="mt-btn" onClick={() => setClosing(null)}>취소</button><button className="mt-btn mt-btn--danger" onClick={() => { closeMatch(closing); setClosing(null); toast('대화방을 종료했어요.'); }}>종료</button></>}>
          <p className="mt-sub">두 회원 모두 더 이상 메시지를 보낼 수 없어요. 조치는 기록으로 남아요.</p>
        </Modal>
      )}
    </>
  );
}
