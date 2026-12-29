/**
 * 1:1 문의 — 앱 「고객센터 › 1:1 상담」 에서 남긴 문의를 보고 답변한다.
 * 답변하면 앱 「내 문의」 에 답변 완료로 바뀌고 알림 「1:1 상담에 답변이 왔어요」 가 뜬다. 답변은 고칠 수 있다.
 */
import { useMemo, useState } from 'react';
import { withAnswers } from '@shared/support';
import { useAnswerStore, useAppInquiries } from '@/stores/useSupportStore';
import { useAdminStore } from '@/stores/useAdminStore';
import { useAuthStore } from '@/stores/useAuthStore';
import { useToast } from '@/components/ui/Toast';
import { Avatar } from '@/components/ui/Avatar';
import { fromNow } from '@/utils/format';

type Tab = 'WAIT' | 'DONE' | 'ALL';
const TEMPLATES = [
  ['인사', '안녕하세요, 미팅 고객센터예요.\n문의 주셔서 감사해요.\n\n'],
  ['결제 확인', '결제 내역을 확인해 보니 정상적으로 충전되어 있어요. 앱을 완전히 껐다가 다시 열어 「내 정보 › 충전」 에서 남은 개수를 확인해 주세요.'],
  ['매칭 잠금', '매칭은 사진 3장 이상 · 자기소개 20자 이상을 채우고, 가입 후 48시간 첫인상 평가가 끝나면 시작돼요.'],
  ['신고 접수', '말씀해 주신 회원은 신고 내용을 확인한 뒤 운영 정책에 따라 조치할게요. 결과는 앱 알림으로 알려 드려요.'],
] as const;

export default function InquiriesView() {
  const raw = useAppInquiries();
  const { answers, answer } = useAnswerStore();
  const members = useAdminStore((s) => s.members);
  const adminName = useAuthStore((s) => s.adminName) ?? '운영자';
  const toast = useToast((s) => s.show);
  const [tab, setTab] = useState<Tab>('WAIT');
  const [openId, setOpenId] = useState<string | null>(null);
  const [text, setText] = useState('');
  const list = useMemo(() => withAnswers(raw, answers).sort((a, b) => b.at.localeCompare(a.at)), [raw, answers]);
  const rows = list.filter((q) => tab === 'ALL' || q.status === tab);
  const open = list.find((q) => q.id === openId) ?? null;
  const member = (id: string) => members.find((m) => m.id === id);
  const count = (t: Tab) => list.filter((q) => t === 'ALL' || q.status === t).length;

  const pick = (id: string) => {
    setOpenId(id);
    setText(answers[id]?.answer ?? '');
  };
  const send = () => {
    if (!open || text.trim().length < 5) return;
    answer(open.id, text.trim(), adminName);
    toast(answers[open.id] ? '답변을 고쳤어요.' : '답변했어요 — 앱에 바로 알림이 가요.');
  };

  return (
    <>
      <div className="mt-page-head">
        <div><h1>1:1 문의</h1><p>앱 「고객센터 › 1:1 상담」 에서 들어온 문의 — 답변하면 앱 알림으로 바로 알려요. 목표: 1영업일 안 답변.</p></div>
      </div>
      <div className="mt-toolbar">
        <div className="mt-tabs" role="tablist">
          {(['WAIT', 'DONE', 'ALL'] as Tab[]).map((t) => (
            <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'is-on' : ''} onClick={() => setTab(t)}>{t === 'WAIT' ? '답변 대기' : t === 'DONE' ? '답변 완료' : '전체'} <span className="mt-muted mt-num">{count(t)}</span></button>
          ))}
        </div>
      </div>

      <div className="mt-grid mt-grid--2">
        <div className="mt-card mt-section">
          {rows.length === 0 ? <div className="mt-empty">{tab === 'WAIT' ? '기다리는 문의가 없어요' : '문의가 없어요'} — 앱 「내 정보 › 1:1 상담」 에서 남겨 보세요</div> : (
            <table className="mt-table">
              <thead><tr><th>회원</th><th>문의</th><th>상태</th><th>받은 때</th></tr></thead>
              <tbody>
                {rows.map((q) => {
                  const m = member(q.memberId);
                  return (
                    <tr key={q.id} className={openId === q.id ? 'is-on' : ''} onClick={() => pick(q.id)} style={{ cursor: 'pointer' }}>
                      <td><span className="mt-who"><Avatar photo={m?.photos[0]} /><b>{m?.nickname ?? q.memberId}</b></span></td>
                      <td><span className="mt-badge">{q.category}</span> <b>{q.title}</b></td>
                      <td>{q.status === 'DONE' ? <span className="mt-badge mt-badge--success">답변 완료</span> : <span className="mt-badge mt-badge--warning">답변 대기</span>}</td>
                      <td className="mt-sub">{fromNow(q.at)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        <div className="mt-card mt-section">
          {!open ? <div className="mt-empty">왼쪽에서 문의를 고르세요</div> : (
            <div className="mt-form">
              <div className="mt-section__title"><h2>{open.title}</h2><span className="mt-badge">{open.category}</span></div>
              <p className="mt-sub">{member(open.memberId)?.nickname ?? open.memberId} · {fromNow(open.at)} · 회원 {open.memberId}</p>
              <div className="mt-inquiry-body">{open.body}</div>
              {answers[open.id] && <p className="mt-sub">마지막 답변: {answers[open.id].by} · {fromNow(answers[open.id].answeredAt)}</p>}
              <div className="mt-chips">{TEMPLATES.map(([label, t]) => <button key={label} className="mt-chip" type="button" onClick={() => setText((x) => (label === '인사' ? t + x : x + (x ? '\n' : '') + t))}>+ {label}</button>)}</div>
              <label>답변 <textarea className="mt-textarea" rows={8} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} placeholder="연락처 · 계좌 등 개인정보는 묻지 마세요" aria-label="답변" /></label>
              <p className="mt-sub">{text.length} / 1000 · 5자 이상</p>
              <button className="mt-btn mt-btn--primary" disabled={text.trim().length < 5} onClick={send}>{answers[open.id] ? '답변 고치기' : '답변 보내기'}</button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
