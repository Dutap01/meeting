/**
 * 신고 상세 — 사유 · 신고된 대화(신고자가 첨부한 메시지만 · 열 때마다 열람 기록) · 양쪽 이력
 *   → 운영팀 안내 보내기(대상 · 신고자 · 둘 다 — 둘 다면 대화방에도) → 조치 + 메모 → 신고자 알림
 */
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import type { SanctionLevel } from '@shared/types';
import { REPORT_REASONS, SANCTION_LEVELS, AUTO_BAN_REPORTS } from '@shared/constants';
import { OPS_TARGETS, OPS_TEMPLATES, OPS_TEXT_MAX, type OpsTarget } from '@shared/support';
import { useOpsStore } from '@/stores/useSupportStore';
import { useAdminStore, memberOf } from '@/stores/useAdminStore';
import { useAuthStore } from '@/stores/useAuthStore';
import { Avatar } from '@/components/ui/Avatar';
import { MemberStatusBadge, ReportStatusBadge } from '@/components/ui/Badges';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { fmtDateTime, fromNow } from '@/utils/format';

const OPTIONS: (SanctionLevel | 'NONE')[] = ['NONE', 'WARNING', 'SUSPEND_7', 'SUSPEND_30', 'BAN'];
const label = (x: SanctionLevel | 'NONE') => (x === 'NONE' ? '위반 없음' : SANCTION_LEVELS[x].label);

export default function ReportDetailView() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { reports, members, sanctions, settings, handleReport } = useAdminStore();
  const adminName = useAuthStore((s) => s.adminName) ?? '운영자';
  const toast = useToast((s) => s.show);
  const [action, setAction] = useState<SanctionLevel | 'NONE'>('WARNING');
  const [memo, setMemo] = useState('');
  const [open, setOpen] = useState(false);
  const { ops, views, sendOps, logView } = useOpsStore();
  const [shown, setShown] = useState(false);
  const [opsTo, setOpsTo] = useState<OpsTarget>('TARGET');
  const [opsText, setOpsText] = useState('');
  const [opsConfirm, setOpsConfirm] = useState(false);

  const r = reports.find((x) => x.id === id);
  if (!r) return <div className="mt-empty">신고를 찾을 수 없어요. <Link to="/admin/reports">목록으로</Link></div>;
  const target = memberOf(members, r.targetId);
  const reporter = memberOf(members, r.reporterId);
  const targetReports = reports.filter((x) => x.targetId === r.targetId);
  const targetSanctions = sanctions.filter((s) => s.memberId === r.targetId);
  // 자동 영구 정지 — 위반 확인(RESOLVED) 신고의 서로 다른 신고자 수 · 이번에 위반으로 처리하면 몇 건이 되는지
  const banAt = settings.autoBanReports ?? AUTO_BAN_REPORTS;
  const confirmed = new Set(targetReports.filter((x) => x.status === 'RESOLVED').map((x) => x.reporterId));
  const willConfirm = new Set([...confirmed, r.reporterId]).size;
  const willAutoBan = banAt > 0 && action !== 'NONE' && action !== 'BAN' && willConfirm >= banAt && target?.status !== 'BANNED';

  const sent = ops.filter((o) => o.reportId === r.id);
  const viewLog = views[r.id] ?? [];
  const toIds = (t: OpsTarget) => (t === 'TARGET' ? [r.targetId] : t === 'REPORTER' ? [r.reporterId] : [r.targetId, r.reporterId]);
  const toName = (t: OpsTarget) => (t === 'TARGET' ? target?.nickname : t === 'REPORTER' ? reporter?.nickname : `${target?.nickname} · ${reporter?.nickname}`);
  const openChat = () => { logView(r.id, adminName); setShown(true); };
  const doSendOps = () => {
    sendOps({ reportId: r.id, roomId: r.roomId, target: opsTo, to: toIds(opsTo), text: opsText.trim(), by: adminName });
    setOpsConfirm(false);
    setOpsText('');
    toast(`운영팀 안내를 보냈어요 — ${toName(opsTo)} 님`);
  };

  const submit = () => {
    handleReport(r.id, action, memo, adminName);
    setOpen(false);
    toast(willAutoBan
      ? `조치했어요 — 위반 확인 ${willConfirm}건이 되어 ${target?.nickname ?? '회원'} 님을 자동 영구 정지했어요.`
      : `조치했어요 — ${reporter?.nickname ?? '신고자'} 님에게 결과 알림을 보냈어요.`);
    navigate('/admin/reports');
  };

  return (
    <>
      <Link to="/admin/reports" className="mt-back">← 신고 목록</Link>
      <div className="mt-page-head">
        <div>
          <h1>{REPORT_REASONS[r.reason]} <ReportStatusBadge status={r.status} /></h1>
          <p>{r.id} · 접수 {fmtDateTime(r.createdAt)} ({fromNow(r.createdAt)})</p>
        </div>
      </div>

      <div className="mt-grid mt-grid--main">
        <div className="mt-grid">
          <div className="mt-card mt-section">
            <div className="mt-section__title"><h2>신고 내용</h2></div>
            <p className="mt-mb-3">“{r.detail}”</p>
            <div className="mt-section__title"><h2>신고된 대화</h2><span className="mt-muted">신고자가 첨부한 메시지만 · 열 때마다 기록돼요</span></div>
            {r.evidence.length === 0 ? <div className="mt-muted">{r.roomId ? '신고자가 대화 첨부에 동의하지 않았어요 — 대화는 볼 수 없어요.' : '첨부된 메시지가 없어요 (프로필 신고).'}</div> : !shown ? (
              <div className="mt-evidence mt-evidence--locked">
                <p className="mt-sub">메시지 {r.evidence.length}개가 첨부됐어요. 신고 처리에 필요할 때만 열어 주세요.</p>
                <button className="mt-btn mt-btn--primary" type="button" onClick={openChat}>신고된 대화 보기</button>
              </div>
            ) : (
              <div className="mt-evidence">
                {r.evidence.map((e) => (
                  <div key={e.id} className={`mt-bubble ${e.senderId === r.targetId ? 'mt-bubble--target' : 'mt-bubble--reporter'}`}>
                    {e.kind === 'IMAGE' ? '[사진]' : e.kind === 'VIDEO' ? '[동영상]' : e.text}
                    <small>{e.senderId === r.targetId ? target?.nickname : reporter?.nickname} · {fmtDateTime(e.sentAt)}</small>
                  </div>
                ))}
              </div>
            )}
            {viewLog.length > 0 && (
              <p className="mt-muted mt-small mt-mt-3">열람 기록 · {viewLog.slice(0, 5).map((v) => `${v.by} ${fmtDateTime(v.at)}`).join(' / ')}{viewLog.length > 5 ? ` 외 ${viewLog.length - 5}번` : ''}</p>
            )}
          </div>

          <div className="mt-card mt-section">
            <div className="mt-section__title"><h2>운영팀 안내 보내기</h2><span className="mt-muted">앱 알림으로 가요 · 대화에 직접 끼어들지 않아요</span></div>
            <div className="mt-choice mt-mb-3" role="radiogroup" aria-label="받는 사람">
              {(Object.keys(OPS_TARGETS) as OpsTarget[]).map((t) => (
                <label key={t} className={opsTo === t ? 'is-on' : ''}>
                  <input type="radio" name="opsTo" checked={opsTo === t} onChange={() => setOpsTo(t)} /> {t === 'BOTH' && !r.roomId ? '두 사람 모두에게' : OPS_TARGETS[t]}
                </label>
              ))}
            </div>
            <div className="mt-chips mt-mb-3">{OPS_TEMPLATES.map((x) => <button key={x.label} className="mt-chip" type="button" onClick={() => setOpsText(x.text)}>+ {x.label}</button>)}</div>
            <textarea className="mt-textarea" rows={4} maxLength={OPS_TEXT_MAX} value={opsText} onChange={(e) => setOpsText(e.target.value)} placeholder="회원에게 보낼 안내 — 신고자가 누구인지는 적지 마세요" aria-label="운영팀 안내 내용" />
            <div className="mt-actions mt-actions--end">
              <span className="mt-muted mt-small">{opsText.length} / {OPS_TEXT_MAX}</span>
              <button className="mt-btn mt-btn--primary" disabled={!opsText.trim()} onClick={() => setOpsConfirm(true)}>안내 보내기</button>
            </div>
            {sent.length > 0 && (
              <ul className="mt-ops-log">
                {sent.map((o) => (
                  <li key={o.id}><b>{OPS_TARGETS[o.target].replace(' (대화방에도)', '')}</b> · {o.by} · {fmtDateTime(o.at)}<p>{o.text}</p></li>
                ))}
              </ul>
            )}
          </div>

          {r.status === 'PENDING' ? (
            <div className="mt-card mt-section">
              <div className="mt-section__title"><h2>조치</h2></div>
              <div className="mt-choice" role="radiogroup" aria-label="조치">
                {OPTIONS.map((x) => (
                  <label key={x} className={action === x ? 'is-on' : ''}>
                    <input type="radio" name="action" checked={action === x} onChange={() => setAction(x)} /> {label(x)}
                  </label>
                ))}
              </div>
              {banAt > 0 && (
                <p className={`mt-sub mt-mt-3${willAutoBan ? ' mt-text-danger' : ''}`} role={willAutoBan ? 'alert' : undefined}>
                  {willAutoBan
                    ? `이 회원의 위반 확인 신고가 ${willConfirm}건이 돼요 — 처리하면 자동으로 영구 정지돼요 (기준 ${banAt}건)`
                    : `위반 확인 신고 ${confirmed.size}건 / 자동 영구 정지 기준 ${banAt}건`}
                </p>
              )}
              <textarea className="mt-textarea mt-mt-3" placeholder="처리 메모 (필수) — 판단 근거를 남겨요" value={memo} onChange={(e) => setMemo(e.target.value)} aria-label="처리 메모" />
              <div className="mt-actions mt-actions--end">
                <button className={`mt-btn ${action === 'BAN' ? 'mt-btn--danger' : 'mt-btn--primary'}`} disabled={!memo.trim()} onClick={() => setOpen(true)}>{label(action)} 처리</button>
              </div>
            </div>
          ) : (
            <div className="mt-card mt-section">
              <div className="mt-section__title"><h2>처리 결과</h2></div>
              <dl className="mt-kv">
                <dt>조치</dt><dd><b>{r.action ? label(r.action) : '-'}</b></dd>
                <dt>메모</dt><dd>{r.memo}</dd>
                <dt>처리</dt><dd>{r.handledBy} · {fmtDateTime(r.handledAt)}</dd>
              </dl>
            </div>
          )}
        </div>

        <div className="mt-grid">
          {[{ t: '신고 대상', m: target }, { t: '신고한 사람', m: reporter }].map(({ t, m }) => (
            <div key={t} className="mt-card mt-section">
              <div className="mt-section__title"><h2>{t}</h2>{m && <MemberStatusBadge status={m.status} />}</div>
              {m ? (
                <Link to={`/admin/members/${m.id}`} className="mt-who">
                  <Avatar photo={m.photos[0]} size={44} />
                  <span><b>{m.nickname}</b><small>{m.gender === 'F' ? '여' : '남'} · {m.age} · {m.region}</small></span>
                </Link>
              ) : <span className="mt-muted">알 수 없음</span>}
            </div>
          ))}
          <div className="mt-card mt-section">
            <div className="mt-section__title"><h2>대상의 이력</h2></div>
            <dl className="mt-kv">
              <dt>받은 신고</dt><dd className="mt-num">{targetReports.length}건</dd>
              <dt>제재</dt><dd>{targetSanctions.length === 0 ? '없음' : targetSanctions.map((s) => SANCTION_LEVELS[s.level].label).join(' · ')}</dd>
            </dl>
            <p className="mt-muted mt-small mt-mt-3">제재 기준: 경고 → 7일 → 30일 → 영구. 사기 · 음란물 · 미성년자는 바로 영구 정지.</p>
          </div>
        </div>
      </div>

      {opsConfirm && (
        <Modal title="운영팀 안내를 보낼까요?" onClose={() => setOpsConfirm(false)}
          footer={<><button className="mt-btn" onClick={() => setOpsConfirm(false)}>취소</button><button className="mt-btn mt-btn--primary" onClick={doSendOps}>보내기</button></>}>
          <p className="mt-sub">{toName(opsTo)} 님에게 앱 알림으로 가요{opsTo === 'BOTH' && r.roomId ? ' · 대화방에도 「운영팀 안내」로 남아요' : ''}. 보낸 뒤에는 고칠 수 없어요.</p>
          <div className="mt-notice-preview mt-mt-3">{opsText.trim()}</div>
        </Modal>
      )}

      {open && (
        <Modal title={`${label(action)}(으)로 처리할까요?`} onClose={() => setOpen(false)}
          footer={<><button className="mt-btn" onClick={() => setOpen(false)}>취소</button><button className={`mt-btn ${action === 'BAN' ? 'mt-btn--danger' : 'mt-btn--primary'}`} onClick={submit}>처리</button></>}>
          <p className="mt-sub">{target?.nickname} 님에게 조치가 적용되고, {reporter?.nickname} 님에게 「신고를 처리했어요」 알림이 가요.</p>
        </Modal>
      )}
    </>
  );
}
