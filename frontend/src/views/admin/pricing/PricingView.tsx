/**
 * 요금 설정 — 매일 무료 사용량(하트 · 랜덤 연결)과 충전 상품(개수 · 가격 · 표시 문구 · 판매 여부)을 정한다.
 * 저장하면 앱 충전 화면 · 남은 사용량에 바로 반영된다. 아래에 앱에서 일어난 충전 기록(예시 결제)을 보여 준다.
 */
import { Fragment, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { PACK_KIND, won } from '@shared/constants';
import { perUnit, type PricedPack, type PricingSettings } from '@shared/pricing';
import { usePricingStore } from '@/stores/usePricingStore';
import { useAdminStore } from '@/stores/useAdminStore';
import { SITE } from '@/config/site';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { fromNow } from '@/utils/format';
import { Icon } from '@/components/ui/Icon';

interface Purchase { id: string; memberId: string; packId: string; price: number; at: string }

function readPurchases(): Purchase[] {
  try {
    const raw = localStorage.getItem(SITE.appStorageKey);
    const list = raw ? JSON.parse(raw)?.state?.purchases : null;
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

const KINDS = ['hearts', 'random'] as const;
const clone = (p: PricingSettings): PricingSettings => ({ free: { ...p.free }, packs: p.packs.map((x) => ({ ...x })) });

export default function PricingView() {
  const store = usePricingStore();
  const members = useAdminStore((s) => s.members);
  const toast = useToast((s) => s.show);
  const [draft, setDraft] = useState<PricingSettings>(() => clone(store));
  const [confirmReset, setConfirmReset] = useState(false);
  const [buys, setBuys] = useState<Purchase[]>(readPurchases);
  const dirty = JSON.stringify(draft) !== JSON.stringify({ free: store.free, packs: store.packs });

  useEffect(() => {
    const t = window.setInterval(() => setBuys(readPurchases()), 3000);
    return () => window.clearInterval(t);
  }, []);

  const setPack = (id: string, patch: Partial<PricedPack>) => setDraft((d) => ({ ...d, packs: d.packs.map((p) => (p.id === id ? { ...p, ...patch } : p)) }));
  const addPack = (kind: PricedPack['kind']) =>
    setDraft((d) => ({ ...d, packs: [...d.packs, { id: `${kind === 'hearts' ? 'H' : 'R'}-${Date.now().toString(36)}`, kind, amount: 1, price: 1000, active: false }] }));
  const removePack = (id: string) => setDraft((d) => ({ ...d, packs: d.packs.filter((p) => p.id !== id) }));

  const problems = useMemo(() => {
    const out: string[] = [];
    if (draft.free.likes < 0 || draft.free.random < 0) out.push('무료 사용량은 0 이상이어야 해요.');
    draft.packs.forEach((p) => { if (p.amount < 1 || p.price < 100) out.push(`${PACK_KIND[p.kind].name} 상품의 개수는 1 이상, 가격은 100원 이상이어야 해요.`); });
    KINDS.forEach((k) => { if (!draft.packs.some((p) => p.kind === k && p.active)) out.push(`판매 중인 ${PACK_KIND[k].name} 상품이 하나도 없어요.`); });
    return [...new Set(out)];
  }, [draft]);

  const revenue = useMemo(() => {
    const total = buys.reduce((n, b) => n + b.price, 0);
    const byPack = new Map<string, { count: number; sum: number }>();
    buys.forEach((b) => { const v = byPack.get(b.packId) ?? { count: 0, sum: 0 }; byPack.set(b.packId, { count: v.count + 1, sum: v.sum + b.price }); });
    return { total, byPack };
  }, [buys]);
  const packName = (id: string) => { const p = store.packs.find((x) => x.id === id); return p ? `${PACK_KIND[p.kind].name} ${p.amount}${PACK_KIND[p.kind].unit}` : id; };

  return (
    <>
      <div className="mt-page-head">
        <div><h1>요금 설정</h1><p>매일 무료 사용량과 충전 상품(하트 · 랜덤 연결) 가격을 정해요. 저장하면 앱에 바로 반영돼요.</p></div>
        <div className="mt-actions">
          <button className="mt-btn mt-btn--sm" onClick={() => setConfirmReset(true)}>기본값으로</button>
          <button className="mt-btn mt-btn--sm" disabled={!dirty} onClick={() => setDraft(clone(store))}>되돌리기</button>
          <button className="mt-btn mt-btn--primary mt-btn--sm" disabled={!dirty || problems.length > 0} onClick={() => { store.save(draft); toast('요금을 저장했어요. 앱에 바로 반영돼요.'); }}>저장</button>
        </div>
      </div>
      <div className="mt-note">ⓘ 구독(월정액)이 아니라 개수로 사는 방식이에요. 가격은 예시 — 본 개발에서는 앱스토어 · 구글 플레이에 같은 상품을 등록해요 (스토어 가격 단계에 맞춰야 해요).</div>
      {problems.length > 0 && <div className="mt-note mt-note--danger">{problems.map((p) => <div key={p}>{p}</div>)}</div>}

      <div className="mt-grid mt-grid--main mt-grid--gap">
        <div className="mt-grid">
          <div className="mt-card mt-section">
            <div className="mt-section__title"><h2>매일 무료 사용량</h2><span className="mt-muted mt-small">다 쓰면 충전분을 써요 · 매일 0시 초기화(본 개발)</span></div>
            <div className="mt-pricing-free">
              {KINDS.map((k) => (
                <label key={k} className="mt-pricing-free__item">
                  <span><Icon name={k === 'hearts' ? 'heart' : 'dice'} />무료 {PACK_KIND[k].name}</span>
                  <span className="mt-who"><input className="mt-input mt-input--xs" type="number" min={0} value={k === 'hearts' ? draft.free.likes : draft.free.random} onChange={(e) => { const n = Math.max(0, Number(e.target.value) || 0); setDraft((d) => ({ ...d, free: k === 'hearts' ? { ...d.free, likes: n } : { ...d.free, random: n } })); }} aria-label={`무료 ${PACK_KIND[k].name}`} />{PACK_KIND[k].unit} / 하루</span>
                </label>
              ))}
            </div>
          </div>

          {KINDS.map((k) => (
            <div key={k} className="mt-card mt-section">
              <div className="mt-section__title"><h2>{PACK_KIND[k].name} 상품</h2><button className="mt-btn mt-btn--sm" onClick={() => addPack(k)}>+ 상품 추가</button></div>
              <table className="mt-table">
                <thead><tr><th>개수</th><th>가격</th><th>{PACK_KIND[k].unit}당</th><th>표시 문구</th><th>판매</th><th /></tr></thead>
                <tbody>
                  {draft.packs.filter((p) => p.kind === k).map((p) => (
                    <tr key={p.id} className={p.active ? '' : 'is-off'}>
                      <td><span className="mt-who"><input className="mt-input mt-input--xs" type="number" min={1} value={p.amount} onChange={(e) => setPack(p.id, { amount: Math.max(0, Number(e.target.value) || 0) })} aria-label="개수" />{PACK_KIND[k].unit}</span></td>
                      <td><span className="mt-who"><input className="mt-input mt-input--md" type="number" min={0} step={100} value={p.price} onChange={(e) => setPack(p.id, { price: Math.max(0, Number(e.target.value) || 0) })} aria-label="가격" />원</span></td>
                      <td className="mt-muted">{won(perUnit(p))}</td>
                      <td><input className="mt-input mt-input--md" placeholder="예: 인기 · 20% 할인" value={p.tag ?? ''} onChange={(e) => setPack(p.id, { tag: e.target.value || undefined })} aria-label="표시 문구" /></td>
                      <td><label className="mt-switch"><input type="checkbox" checked={p.active} onChange={() => setPack(p.id, { active: !p.active })} aria-label="판매" /><span /></label></td>
                      <td><button className="mt-btn mt-btn--ghost mt-btn--sm" onClick={() => removePack(p.id)} aria-label="상품 삭제">삭제</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>

        <div className="mt-grid">
          <div className="mt-card mt-section">
            <div className="mt-section__title"><h2>앱 충전 화면 미리보기</h2></div>
            {KINDS.map((k) => (
              <div key={k} className="mt-mb-3">
                <p className="mt-small mt-muted mt-mb-2">{PACK_KIND[k].name} · 매일 무료 {k === 'hearts' ? draft.free.likes : draft.free.random}{PACK_KIND[k].unit}</p>
                <div className="mt-pricing-preview">
                  {draft.packs.filter((p) => p.kind === k && p.active).map((p) => (
                    <div key={p.id} className="mt-pricing-preview__pack">
                      {p.tag && <em>{p.tag}</em>}
                      <b>{p.amount}<small>{PACK_KIND[k].unit}</small></b>
                      <span>{won(p.price)}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-card mt-section">
            <div className="mt-section__title"><h2>충전 기록</h2><span className="mt-muted mt-small">앱에서 예시 결제한 것</span></div>
            <div className="mt-stat"><span className="mt-stat__label">합계 {buys.length}건</span><span className="mt-stat__value">{won(revenue.total)}</span></div>
            {buys.length === 0 ? <div className="mt-empty">아직 없어요 — 앱 「내 정보 › 충전」에서 사 보세요</div> : (
              <>
                <dl className="mt-kv mt-mt-2">{[...revenue.byPack].map(([id, v]) => <Fragment key={id}><dt>{packName(id)}</dt><dd>{v.count}건 · {won(v.sum)}</dd></Fragment>)}</dl>
                <div className="mt-timeline mt-mt-3">
                  {buys.slice(0, 6).map((b) => {
                    const m = members.find((x) => x.id === b.memberId);
                    return <div key={b.id} className="mt-who mt-who--between"><Link to={`/admin/members/${b.memberId}`}>{m?.nickname ?? b.memberId}</Link><span>{packName(b.packId)} · {won(b.price)}</span><span className="mt-muted mt-small">{fromNow(b.at)}</span></div>;
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {confirmReset && <Modal title="기본 요금으로 되돌릴까요?" onClose={() => setConfirmReset(false)}
        footer={<><button className="mt-btn" onClick={() => setConfirmReset(false)}>취소</button><button className="mt-btn mt-btn--danger" onClick={() => { store.resetPricing(); setDraft(clone(usePricingStore.getState())); setConfirmReset(false); toast('기본 요금으로 되돌렸어요.'); }}>되돌리기</button></>}>
        <p className="mt-modal__desc">무료 하트 5 · 랜덤 3, 하트 5/10/30/50개 · 랜덤 3/10/30회 기본 상품으로 바뀌고 앱에 바로 반영돼요.</p>
      </Modal>}
    </>
  );
}
