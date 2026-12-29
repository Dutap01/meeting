/** 회원 상세 — 프로필 · 받은/한 신고 · 제재 이력 · 정지 / 해제 */
import { Fragment, useState } from 'react';
import { Link, useParams } from 'react-router';
import { INTEREST_MAP, LOOKING_FOR, REPORT_REASONS, SANCTION_LEVELS } from '@shared/constants';
import { useAdminStore, phoneOf } from '@/stores/useAdminStore';
import { useAuthStore } from '@/stores/useAuthStore';
import { Avatar, PhotoTile } from '@/components/ui/Avatar';
import { MemberStatusBadge, ReportStatusBadge } from '@/components/ui/Badges';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { fmtDate, fmtDateTime, fromNow } from '@/utils/format';
import { Icon } from '@/components/ui/Icon';

export default function MemberDetailView() {
  const { id = '' } = useParams();
  const { members, reports, sanctions, matches, setMemberStatus } = useAdminStore();
  const adminName = useAuthStore((s) => s.adminName) ?? '운영자';
  const toast = useToast((s) => s.show);
  const [confirm, setConfirm] = useState<'SUSPENDED' | 'BANNED' | 'ACTIVE' | null>(null);
  const [reason, setReason] = useState('');

  const m = members.find((x) => x.id === id);
  if (!m) return <div className="mt-empty">회원을 찾을 수 없어요. <Link to="/admin/members">목록으로</Link></div>;

  const received = reports.filter((r) => r.targetId === m.id);
  const sent = reports.filter((r) => r.reporterId === m.id);
  const mySanctions = sanctions.filter((s) => s.memberId === m.id);
  const myMatches = matches.filter((x) => x.memberIds.includes(m.id));

  const apply = () => {
    if (!confirm) return;
    setMemberStatus(m.id, confirm, reason || (confirm === 'ACTIVE' ? '정지 해제' : '운영자 조치'), adminName);
    toast(confirm === 'ACTIVE' ? '정지를 풀었어요.' : confirm === 'BANNED' ? '영구 정지했어요.' : '7일 정지했어요.');
    setConfirm(null);
    setReason('');
  };

  return (
    <>
      <Link to="/admin/members" className="mt-back">← 회원 목록</Link>
      <div className="mt-page-head">
        <div className="mt-who">
          <Avatar photo={m.photos[0]} size={52} />
          <div>
            <h1>{m.nickname} <MemberStatusBadge status={m.status} /></h1>
            <p>{m.id}{m.loginId && ` · 로그인 ${m.loginId}`} · 가입 {fmtDate(m.joinedAt)} · 마지막 접속 {fromNow(m.lastActiveAt)}</p>
          </div>
        </div>
        <div className="mt-actions">
          {m.status === 'ACTIVE' ? (
            <>
              <button className="mt-btn" onClick={() => setConfirm('SUSPENDED')}><Icon name="pause" />7일 정지</button>
              <button className="mt-btn mt-btn--danger" onClick={() => setConfirm('BANNED')}><Icon name="ban" />영구 정지</button>
            </>
          ) : (
            <button className="mt-btn" onClick={() => setConfirm('ACTIVE')}>정지 해제</button>
          )}
        </div>
      </div>

      <div className="mt-grid mt-grid--main">
        <div className="mt-grid">
          <div className="mt-card mt-section">
            <div className="mt-section__title"><h2>프로필</h2><span className="mt-muted">사진 {m.photos.length}장 · 예시 이미지</span></div>
            <div className="mt-photos">
              {m.photos.map((p, i) => <PhotoTile key={p.id} photo={p} main={i === 0} />)}
            </div>
            <dl className="mt-kv">
              <dt>성별 · 나이</dt><dd>{m.gender === 'F' ? '여성' : '남성'} · 만 {m.age}세</dd>
              <dt>지역</dt><dd>{m.region}</dd>
              <dt>직업 · 키</dt><dd>{m.job ?? '-'} · {m.heightCm ?? '-'}cm</dd>
              <dt>학력 · MBTI</dt><dd>{m.education ?? '-'} · {m.mbti ?? '-'}</dd>
              <dt>음주 · 흡연 · 종교</dt><dd>{[m.drinking, m.smoking, m.religion].map((x) => x ?? '-').join(' · ')}</dd>
              <dt>첫인상 점수</dt><dd>{m.reviewUntil && new Date(m.reviewUntil).getTime() > Date.now() ? <span className="mt-badge mt-badge--info"><Icon name="clock" />평가 중 · {m.scoreCount ?? 0}개</span> : m.score !== undefined ? <><b>{m.score.toFixed(1)}</b> / 5 <span className="mt-muted mt-small">· 평가 {m.scoreCount ?? 0}개 · 본인 · 관리자만 봄</span></> : '-'}</dd>
              <dt>원하는 만남</dt><dd>{m.lookingFor ? LOOKING_FOR[m.lookingFor].label : '-'}</dd>
              <dt>휴대폰</dt><dd>{phoneOf(m).tail ? `010-****-${phoneOf(m).tail}` : '-'}{m.status === 'BANNED' && <span className="mt-badge mt-badge--danger mt-ml-1">이 번호로 다시 가입 못 함</span>}</dd>
              <dt>인증</dt><dd>{m.verified?.phone ? <span className="mt-badge mt-badge--success"><Icon name="check" />본인</span> : <span className="mt-badge">본인 미인증</span>} {m.verified?.photo ? <span className="mt-badge mt-badge--success"><Icon name="check" />사진</span> : <span className="mt-badge">사진 미인증</span>}</dd>
              <dt>자기소개</dt><dd>{m.intro}</dd>
              {(m.prompts ?? []).map((p) => <Fragment key={p.q}><dt>{p.q}</dt><dd>{p.a}</dd></Fragment>)}
              <dt>관심사</dt>
              <dd className="mt-chips">{m.interests.map((i) => <span key={i} className="mt-chip">{INTEREST_MAP[i]?.label ?? i}</span>)}</dd>
            </dl>
          </div>
          <div className="mt-card mt-section">
            <div className="mt-section__title"><h2>받은 신고 {received.length}건</h2></div>
            {received.length === 0 ? <div className="mt-empty">받은 신고가 없어요.</div> : (
              <table className="mt-table">
                <tbody>
                  {received.map((r) => (
                    <tr key={r.id}><td><Link to={`/admin/reports/${r.id}`}><b>{REPORT_REASONS[r.reason]}</b></Link><div className="mt-sub mt-text-sm">{r.detail}</div></td><td><ReportStatusBadge status={r.status} /></td><td className="mt-muted">{fromNow(r.createdAt)}</td></tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        <div className="mt-grid">
          <div className="mt-card mt-section">
            <div className="mt-section__title"><h2>제재 이력</h2></div>
            {mySanctions.length === 0 ? <div className="mt-muted">없음</div> : (
              <div className="mt-timeline">
                {mySanctions.map((s) => (
                  <div key={s.id} className="mt-timeline__row"><span className="mt-timeline__dot" /><div><b>{SANCTION_LEVELS[s.level].label}</b> — {s.reason}<div className="mt-muted">{fmtDateTime(s.createdAt)} · {s.by}{s.until && ` · ${fmtDate(s.until)}까지`}</div></div></div>
                ))}
              </div>
            )}
          </div>
          <div className="mt-card mt-section">
            <div className="mt-section__title"><h2>이 회원이 한 신고</h2></div>
            {sent.length === 0 ? <div className="mt-muted">없음</div> : sent.map((r) => <div key={r.id}><Link to={`/admin/reports/${r.id}`}>{REPORT_REASONS[r.reason]}</Link> <ReportStatusBadge status={r.status} /></div>)}
          </div>
          <div className="mt-card mt-section">
            <div className="mt-section__title"><h2>매칭 {myMatches.length}건</h2><Link to="/admin/matches" className="mt-sub">매칭 관리 →</Link></div>
            <p className="mt-muted mt-text-sm">대화 내용은 신고가 들어온 대화방만 신고 처리 화면에서 볼 수 있어요.</p>
          </div>
        </div>
      </div>

      {confirm && (
        <Modal
          title={confirm === 'ACTIVE' ? '정지를 풀까요?' : confirm === 'BANNED' ? '영구 정지할까요?' : '7일 정지할까요?'}
          onClose={() => setConfirm(null)}
          footer={<><button className="mt-btn" onClick={() => setConfirm(null)}>취소</button><button className={`mt-btn ${confirm === 'ACTIVE' ? 'mt-btn--primary' : 'mt-btn--danger'}`} onClick={apply} disabled={confirm !== 'ACTIVE' && !reason.trim()}>확인</button></>}
        >
          <p className="mt-modal__desc">{m.nickname} 님에게 앱 알림이 가요. 조치는 기록으로 남아요.</p>
          <textarea className="mt-textarea" placeholder={confirm === 'ACTIVE' ? '메모 (선택)' : '사유 (필수)'} value={reason} onChange={(e) => setReason(e.target.value)} aria-label="사유" />
        </Modal>
      )}
    </>
  );
}
