/**
 * 이벤트 관리 — 앱 홈 맨 위 슬라이드 배너를 만들고 · 고치고 · 지우고 · 켜고 끄고 · 순서를 바꾼다.
 * 저장하면 앱 홈에 바로 반영된다 (켜짐 + 기간 안인 배너만, 목록 순서대로).
 */
import { useState } from 'react';
import { EVENT_LINKS, liveEvents, type EventBanner, type EventLink } from '@shared/events';
import { useEventStore } from '@/stores/useEventStore';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';

const EMPTY: EventBanner = { id: '', title: '', sub: '', colors: ['#FF6B6B', '#FF9A76'], link: 'NONE', active: true };
const PRESETS: [string, string][] = [['#FF6B6B', '#FF9A76'], ['#A18CD1', '#FBC2EB'], ['#43C6AC', '#8FD3F4'], ['#F6D365', '#FDA085'], ['#667EEA', '#764BA2'], ['#1F1A1C', '#6E6468']];

function period(e: EventBanner) {
  if (!e.startDate && !e.endDate) return '늘';
  return `${e.startDate ?? '지금'} ~ ${e.endDate ?? ''}`;
}

function Banner({ e }: { e: EventBanner }) {
  return (
    <div className="mt-event-banner" style={{ background: `linear-gradient(135deg, ${e.colors[0]}, ${e.colors[1]})` }}>
      <div><em>EVENT</em><b>{e.title || '제목'}</b><span>{e.sub || '설명'}</span></div>
    </div>
  );
}

export default function EventsView() {
  const { events, upsert, remove, toggle, move, resetEvents } = useEventStore();
  const toast = useToast((s) => s.show);
  const [draft, setDraft] = useState<EventBanner>(EMPTY);
  const [del, setDel] = useState<EventBanner | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const live = new Set(liveEvents(events).map((e) => e.id));
  const editing = !!draft.id;
  const bad = !draft.title.trim() ? '제목을 적어 주세요' : draft.startDate && draft.endDate && draft.startDate > draft.endDate ? '끝나는 날이 시작일보다 빨라요' : '';
  const set = (p: Partial<EventBanner>) => setDraft((d) => ({ ...d, ...p }));

  const save = () => {
    if (bad) return;
    const e = { ...draft, id: draft.id || `ev-${Date.now().toString(36)}`, title: draft.title.trim(), sub: draft.sub.trim(), startDate: draft.startDate || undefined, endDate: draft.endDate || undefined };
    upsert(e);
    toast(editing ? '이벤트를 고쳤어요 — 앱 홈에 바로 반영돼요.' : '이벤트를 만들었어요 — 앱 홈에 바로 반영돼요.');
    setDraft(EMPTY);
  };

  return (
    <>
      <div className="mt-page-head">
        <div><h1>이벤트 관리</h1><p>앱 홈 맨 위 슬라이드 배너 — 켜져 있고 기간 안인 것만 목록 순서대로 4초마다 넘어가요.</p></div>
        <button className="mt-btn mt-btn--ghost mt-btn--sm" onClick={() => setConfirmReset(true)}>예시로 되돌리기</button>
      </div>

      <div className="mt-grid mt-grid--main">
        <div className="mt-card mt-section">
          <div className="mt-section__title"><h2>배너 {events.length}개 · 앱에 보이는 것 {live.size}개</h2><button className="mt-btn mt-btn--primary mt-btn--sm" onClick={() => setDraft(EMPTY)}>+ 새 이벤트</button></div>
          {events.length === 0 ? <div className="mt-empty">이벤트가 없어요 — 오른쪽에서 만들어 보세요 (없으면 앱 홈에 배너가 안 보여요)</div> : (
            <table className="mt-table">
              <thead><tr><th>순서</th><th>배너</th><th className="mt-nowrap">이동</th><th>기간</th><th>노출</th><th /></tr></thead>
              <tbody>
                {events.map((e, i) => (
                  <tr key={e.id} className={e.active ? '' : 'is-off'}>
                    <td><span className="mt-who"><button className="mt-btn mt-btn--ghost mt-btn--sm" disabled={i === 0} onClick={() => move(e.id, -1)} aria-label={`${e.title} 위로`}>↑</button><button className="mt-btn mt-btn--ghost mt-btn--sm" disabled={i === events.length - 1} onClick={() => move(e.id, 1)} aria-label={`${e.title} 아래로`}>↓</button></span></td>
                    <td className="mt-event-cell"><span className="mt-who"><span className="mt-event-dot" style={{ background: `linear-gradient(135deg, ${e.colors[0]}, ${e.colors[1]})` }} /><span><b>{e.title}</b><small>{e.sub}</small></span></span></td>
                    <td className="mt-muted mt-nowrap">{EVENT_LINKS[e.link]}</td>
                    <td className="mt-num mt-small">{period(e).split(' ~ ').map((x, j, all) => <span key={j} className="mt-nowrap">{x}{j < all.length - 1 ? ' ~ ' : ''}</span>)}{e.active && !live.has(e.id) && <div className="mt-badge mt-badge--warning">기간 밖</div>}</td>
                    <td><label className="mt-switch"><input type="checkbox" checked={e.active} onChange={() => toggle(e.id)} aria-label={`${e.title} 노출`} /><span /></label></td>
                    <td><span className="mt-who"><button className="mt-btn mt-btn--sm" onClick={() => setDraft({ ...e })}>수정</button><button className="mt-btn mt-btn--ghost mt-btn--sm" onClick={() => setDel(e)} aria-label={`${e.title} 삭제`}>삭제</button></span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="mt-card mt-section">
          <div className="mt-section__title"><h2>{editing ? '이벤트 수정' : '새 이벤트'}</h2>{editing && <button className="mt-btn mt-btn--ghost mt-btn--sm" onClick={() => setDraft(EMPTY)}>취소</button>}</div>
          <Banner e={draft} />
          <div className="mt-form mt-mt-3">
            <label>제목 <input className="mt-input" maxLength={20} value={draft.title} onChange={(e) => set({ title: e.target.value })} placeholder="예) 연말 충전 이벤트" aria-label="제목" /></label>
            <label>설명 <input className="mt-input" maxLength={40} value={draft.sub} onChange={(e) => set({ sub: e.target.value })} placeholder="예) 하트 30개 이상 충전하면 5개 더" aria-label="설명" /></label>
            <div className="mt-form__row">
              <label>누르면 이동 <select className="mt-select" value={draft.link} onChange={(e) => set({ link: e.target.value as EventLink })} aria-label="이동 화면">{(Object.keys(EVENT_LINKS) as EventLink[]).map((k) => <option key={k} value={k}>{EVENT_LINKS[k]}</option>)}</select></label>
            </div>
            <div>색
              <div className="mt-event-presets">
                {PRESETS.map((c) => <button key={c.join()} type="button" className={c.join() === draft.colors.join() ? 'is-on' : ''} style={{ background: `linear-gradient(135deg, ${c[0]}, ${c[1]})` }} onClick={() => set({ colors: c })} aria-label={`색 ${c.join(' ')}`} />)}
                <input type="color" value={draft.colors[0]} onChange={(e) => set({ colors: [e.target.value, draft.colors[1]] })} aria-label="시작 색" />
                <input type="color" value={draft.colors[1]} onChange={(e) => set({ colors: [draft.colors[0], e.target.value] })} aria-label="끝 색" />
              </div>
            </div>
            <div className="mt-form__row">
              <label>시작일 <input className="mt-input" type="date" value={draft.startDate ?? ''} onChange={(e) => set({ startDate: e.target.value || undefined })} aria-label="시작일" /></label>
              <label>종료일 <input className="mt-input" type="date" value={draft.endDate ?? ''} onChange={(e) => set({ endDate: e.target.value || undefined })} aria-label="종료일" /></label>
            </div>
            <label className="mt-who"><span className="mt-switch"><input type="checkbox" checked={draft.active} onChange={() => set({ active: !draft.active })} aria-label="바로 노출" /><span /></span> 저장하면 바로 노출</label>
            {bad && <p className="mt-note mt-note--danger">{bad}</p>}
            <button className="mt-btn mt-btn--primary" disabled={!!bad} onClick={save}>{editing ? '수정 저장' : '이벤트 만들기'}</button>
          </div>
        </div>
      </div>

      {del && (
        <Modal title="이벤트를 삭제할까요?" onClose={() => setDel(null)} footer={<><button className="mt-btn" onClick={() => setDel(null)}>취소</button><button className="mt-btn mt-btn--danger" onClick={() => { remove(del.id); if (draft.id === del.id) setDraft(EMPTY); toast('삭제했어요.'); setDel(null); }}>삭제</button></>}>
          <Banner e={del} />
          <p className="mt-sub mt-mt-2">앱 홈 배너에서도 바로 빠져요. 잠시 숨기려면 삭제 대신 「노출」을 끄세요.</p>
        </Modal>
      )}
      {confirmReset && (
        <Modal title="예시 이벤트로 되돌릴까요?" onClose={() => setConfirmReset(false)} footer={<><button className="mt-btn" onClick={() => setConfirmReset(false)}>취소</button><button className="mt-btn mt-btn--primary" onClick={() => { resetEvents(); setDraft(EMPTY); setConfirmReset(false); toast('예시 이벤트 3개로 되돌렸어요.'); }}>되돌리기</button></>}>
          <p className="mt-sub">지금 만든 이벤트는 사라지고 예시 3개로 바뀌어요.</p>
        </Modal>
      )}
    </>
  );
}
