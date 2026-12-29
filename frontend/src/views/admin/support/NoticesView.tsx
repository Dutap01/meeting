/**
 * 공지사항 — 앱 「내 정보 › 공지사항」 · 알림에 나가는 공지를 쓰고 · 고치고 · 지우고 · 고정한다.
 * 저장하면 앱에 바로 반영된다 (고정 먼저 · 최신순). 새 공지는 앱 알림에 「새 공지」 로 뜬다.
 */
import { useState } from 'react';
import { NOTICE_TAGS, sortNotices, type Notice } from '@shared/support';
import { useNoticeStore } from '@/stores/useSupportStore';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { fmtDate } from '@/utils/format';
import { MOCK_NOW } from '@shared/mocks';
import { Icon } from '@/components/ui/Icon';

const EMPTY: Notice = { id: '', tag: '공지', title: '', body: '', at: '', pinned: false };

export default function NoticesView() {
  const { notices, saveNotice, removeNotice, resetNotices } = useNoticeStore();
  const toast = useToast((s) => s.show);
  const [draft, setDraft] = useState<Notice>(EMPTY);
  const [del, setDel] = useState<Notice | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const editing = !!draft.id;
  const bad = draft.title.trim().length < 2 ? '제목을 2자 이상 적어 주세요' : draft.body.trim().length < 5 ? '내용을 5자 이상 적어 주세요' : '';
  const set = (p: Partial<Notice>) => setDraft((d) => ({ ...d, ...p }));
  const list = sortNotices(notices);

  const save = () => {
    if (bad) return;
    // 고칠 때는 날짜를 그대로, 새 공지는 지금 시각 (앱 알림의 「새 공지」 기준)
    saveNotice({ ...draft, id: draft.id || `nt-${Date.now().toString(36)}`, title: draft.title.trim(), body: draft.body.trim(), at: draft.at || new Date(Math.max(Date.now(), new Date(MOCK_NOW).getTime())).toISOString() });
    toast(editing ? '공지를 고쳤어요.' : '공지를 올렸어요 — 앱 공지사항 · 알림에 바로 떠요.');
    setDraft(EMPTY);
  };

  return (
    <>
      <div className="mt-page-head">
        <div><h1>공지사항</h1><p>앱 「내 정보 › 공지사항」 과 알림에 나가요. 고정 공지는 맨 위에 계속 보여요.</p></div>
        <button className="mt-btn mt-btn--ghost mt-btn--sm" onClick={() => setConfirmReset(true)}>예시로 되돌리기</button>
      </div>

      <div className="mt-grid mt-grid--2">
        <div className="mt-card mt-section">
          <div className="mt-section__title"><h2>공지 {notices.length}개</h2><button className="mt-btn mt-btn--primary mt-btn--sm" onClick={() => setDraft(EMPTY)}>+ 새 공지</button></div>
          {list.length === 0 ? <div className="mt-empty">공지가 없어요</div> : (
            <table className="mt-table">
              <thead><tr><th>종류</th><th>제목</th><th>올린 날</th><th /></tr></thead>
              <tbody>
                {list.map((n) => (
                  <tr key={n.id} className={draft.id === n.id ? 'is-on' : ''}>
                    <td><span className={`mt-badge ${n.tag === '공지' ? 'mt-badge--primary' : n.tag === '이벤트' ? 'mt-badge--warning' : n.tag === '업데이트' ? 'mt-badge--success' : ''}`}>{n.tag}</span></td>
                    <td><b>{n.pinned && <span className="mt-pin"><Icon name="pin" /></span>}{n.title}</b><div className="mt-sub mt-clip">{n.body.split('\n')[0]}</div></td>
                    <td className="mt-num mt-small">{fmtDate(n.at)}</td>
                    <td><span className="mt-who"><button className="mt-btn mt-btn--sm" onClick={() => setDraft({ ...n })}>수정</button><button className="mt-btn mt-btn--ghost mt-btn--sm" onClick={() => setDel(n)} aria-label={`${n.title} 삭제`}>삭제</button></span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="mt-card mt-section">
          <div className="mt-section__title"><h2>{editing ? '공지 수정' : '새 공지'}</h2>{editing && <button className="mt-btn mt-btn--ghost mt-btn--sm" onClick={() => setDraft(EMPTY)}>취소</button>}</div>
          <div className="mt-form">
            <div className="mt-form__row">
              <label>종류 <select className="mt-select" value={draft.tag} onChange={(e) => set({ tag: e.target.value as Notice['tag'] })} aria-label="종류">{NOTICE_TAGS.map((t) => <option key={t}>{t}</option>)}</select></label>
              <label className="mt-who" style={{ alignSelf: 'end' }}><span className="mt-switch"><input type="checkbox" checked={!!draft.pinned} onChange={() => set({ pinned: !draft.pinned })} aria-label="맨 위 고정" /><span /></span> 맨 위 고정</label>
            </div>
            <label>제목 <input className="mt-input" maxLength={40} value={draft.title} onChange={(e) => set({ title: e.target.value })} placeholder="예) 12월 28일 새벽 서버 점검" aria-label="제목" /></label>
            <label>내용 <textarea className="mt-textarea" rows={8} maxLength={1000} value={draft.body} onChange={(e) => set({ body: e.target.value })} placeholder="줄을 바꾸면 앱에서도 줄이 바뀌어요" aria-label="내용" /></label>
            <p className="mt-sub">{draft.body.length} / 1000</p>
            <div className="mt-card mt-notice-preview">
              <small>앱 미리보기</small>
              <div><em>{draft.pinned && '고정 · '}{draft.tag}</em><b>{draft.title || '제목'}</b></div>
              <p>{draft.body || '내용'}</p>
            </div>
            {bad && <p className="mt-note mt-note--danger">{bad}</p>}
            <button className="mt-btn mt-btn--primary" disabled={!!bad} onClick={save}>{editing ? '수정 저장' : '공지 올리기'}</button>
          </div>
        </div>
      </div>

      {del && (
        <Modal title="공지를 삭제할까요?" onClose={() => setDel(null)} footer={<><button className="mt-btn" onClick={() => setDel(null)}>취소</button><button className="mt-btn mt-btn--danger" onClick={() => { removeNotice(del.id); if (draft.id === del.id) setDraft(EMPTY); toast('삭제했어요.'); setDel(null); }}>삭제</button></>}>
          <p><b>{del.title}</b></p><p className="mt-sub">앱 공지사항에서도 바로 빠져요.</p>
        </Modal>
      )}
      {confirmReset && (
        <Modal title="예시 공지로 되돌릴까요?" onClose={() => setConfirmReset(false)} footer={<><button className="mt-btn" onClick={() => setConfirmReset(false)}>취소</button><button className="mt-btn mt-btn--primary" onClick={() => { resetNotices(); setDraft(EMPTY); setConfirmReset(false); toast('예시 공지 4개로 되돌렸어요.'); }}>되돌리기</button></>}>
          <p className="mt-sub">지금 쓴 공지는 사라지고 예시 4개로 바뀌어요.</p>
        </Modal>
      )}
    </>
  );
}
