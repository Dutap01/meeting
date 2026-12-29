/**
 * 금지어 설정 — 대화방에서 못 보내게 할 내용(기본 규칙 전화번호 · 계좌 · 이메일 · 링크 · 외부 메신저 + 관리자가 더한 규칙 · 단어)과
 *   규칙은 켜기/끄기 · 더하기(단어 묶음 · 패턴) · 지우기(기본 규칙도 — 「기본 규칙 되돌리기」 로 다시)
 * 걸렸을 때 동작(보내기 막기 / *** 로 가리기). 바로 앱에 반영되고, 막힌 기록(내용 없이 누가 · 어떤 규칙)을 본다.
 */
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { BUILTIN_RULE_IDS, CUSTOM_RULE_KINDS, checkMessage, isBuiltin, makeCustomRule, validateCustomRule, type CustomRuleKind, type FilterRule } from '@shared/filter';
import { Modal } from '@/components/ui/Modal';
import { useFilterStore } from '@/stores/useFilterStore';
import { useAdminStore } from '@/stores/useAdminStore';
import { SITE } from '@/config/site';
import { Avatar } from '@/components/ui/Avatar';
import { useToast } from '@/components/ui/Toast';
import { fromNow } from '@/utils/format';

interface FilterLog { id: string; memberId: string; roomId: string; hits: string[]; action: 'BLOCK' | 'MASK'; at: string }

function readLogs(): FilterLog[] {
  try {
    const raw = localStorage.getItem(SITE.appStorageKey);
    const logs = raw ? JSON.parse(raw)?.state?.filterLogs : null;
    return Array.isArray(logs) ? logs : [];
  } catch {
    return [];
  }
}

const SAMPLES = ['제 번호 010-1234-5678 이에요', '공일공 일이삼사 오육칠팔', '카톡 아이디 알려 주세요', '우리은행 1002 345 678901 로 보내 주세요', '이번 주말에 러닝 같이 하실래요?'];

export default function FilterView() {
  const f = useFilterStore();
  const members = useAdminStore((s) => s.members);
  const toast = useToast((s) => s.show);
  const [word, setWord] = useState('');
  const [test, setTest] = useState(SAMPLES[0]);
  const [logs, setLogs] = useState<FilterLog[]>(readLogs);
  const result = useMemo(() => checkMessage(test, f), [test, f]);
  const [kind, setKind] = useState<CustomRuleKind>('WORDS');
  const [ruleName, setRuleName] = useState('');
  const [ruleValue, setRuleValue] = useState('');
  const [ruleErr, setRuleErr] = useState('');
  const [del, setDel] = useState<FilterRule | null>(null);
  const missingBuiltins = BUILTIN_RULE_IDS.filter((id) => !f.rules.some((r) => r.id === id)).length;

  const addRule = () => {
    const err = validateCustomRule(kind, ruleName, ruleValue, f.rules);
    if (err) return setRuleErr(err);
    const r = makeCustomRule(kind, ruleName, ruleValue);
    f.addRule(r);
    setRuleName(''); setRuleValue(''); setRuleErr('');
    toast(`「${r.label}」 규칙을 더했어요. 앱에 바로 반영돼요.`);
  };

  useEffect(() => {
    const t = window.setInterval(() => setLogs(readLogs()), 3000);
    return () => window.clearInterval(t);
  }, []);

  const add = () => {
    const w = word.trim();
    if (!w) return;
    f.addWord(w);
    setWord('');
    toast(`「${w}」을(를) 금지어에 넣었어요.`);
  };

  return (
    <>
      <div className="mt-page-head">
        <div><h1>금지어 설정</h1><p>대화방에서 보낼 수 없는 내용을 정해요. 저장하면 앱에 바로 반영돼요.</p></div>
        <button className="mt-btn mt-btn--sm" onClick={() => { f.resetFilter(); toast('기본 설정으로 되돌렸어요.'); }}>기본값으로</button>
      </div>
      <div className="mt-note">ⓘ 개인 연락처 · 계좌 · 외부 메신저로 옮기기는 사기 · 성범죄의 시작인 경우가 많아 기본으로 막아요. 본 개발에서는 서버에서도 한 번 더 검사해요.</div>

      <div className="mt-grid mt-grid--main mt-grid--gap">
        <div className="mt-grid">
          <div className="mt-card mt-section">
            <div className="mt-section__title">
              <h2>규칙 <span className="mt-muted mt-small">{f.rules.length}개</span></h2>
              {missingBuiltins > 0
                ? <button className="mt-btn mt-btn--sm" onClick={() => { f.restoreBuiltins(); toast('지운 기본 규칙을 다시 넣었어요.'); }}>기본 규칙 되돌리기 ({missingBuiltins})</button>
                : <span className="mt-muted mt-small">띄어쓰기 · 하이픈 · 한글 숫자로 피해 써도 찾아요</span>}
            </div>
            {f.rules.length === 0 && <div className="mt-empty">규칙이 없어요 — 연락처가 그대로 오갈 수 있어요</div>}
            {f.rules.map((r) => (
              <div key={r.id} className="mt-setting">
                <div><b>{r.label} <span className={`mt-badge ${isBuiltin(r) ? '' : 'mt-badge--info'}`}>{isBuiltin(r) ? '기본' : CUSTOM_RULE_KINDS[r.kind!].label}</span></b><small>{r.desc}</small></div>
                <span className="mt-who">
                  <label className="mt-switch"><input type="checkbox" checked={r.on} onChange={() => f.toggleRule(r.id)} aria-label={`${r.label} 막기`} /><span /></label>
                  <button className="mt-btn mt-btn--sm mt-btn--ghost" onClick={() => setDel(r)} aria-label={`${r.label} 규칙 지우기`}>지우기</button>
                </span>
              </div>
            ))}

            <div className="mt-rule-add">
              <h3>규칙 더하기</h3>
              <div className="mt-choice mt-mb-3" role="radiogroup" aria-label="규칙 종류">
                {(Object.keys(CUSTOM_RULE_KINDS) as CustomRuleKind[]).map((k) => (
                  <label key={k} className={kind === k ? 'is-on' : ''}><input type="radio" name="ruleKind" checked={kind === k} onChange={() => { setKind(k); setRuleErr(''); }} /> {CUSTOM_RULE_KINDS[k].label}</label>
                ))}
              </div>
              <form className="mt-rule-add__form" onSubmit={(e) => { e.preventDefault(); addRule(); }}>
                <input className="mt-input" placeholder="규칙 이름 — 예: 선입금 요구" value={ruleName} maxLength={20} onChange={(e) => { setRuleName(e.target.value); setRuleErr(''); }} aria-label="규칙 이름" />
                <input className="mt-input" placeholder={kind === 'WORDS' ? '선입금, 입금 먼저, 보증금' : '\\d{3,4}-?\\d{4}'} value={ruleValue} maxLength={200} onChange={(e) => { setRuleValue(e.target.value); setRuleErr(''); }} aria-label={kind === 'WORDS' ? '찾을 단어' : '정규식 패턴'} />
                <button className="mt-btn mt-btn--primary">더하기</button>
              </form>
              <p className={`mt-small mt-mt-3 ${ruleErr ? 'mt-text-danger' : 'mt-muted'}`} role={ruleErr ? 'alert' : undefined}>{ruleErr || CUSTOM_RULE_KINDS[kind].hint}</p>
            </div>
          </div>

          <div className="mt-card mt-section">
            <div className="mt-section__title"><h2>금지어 <span className="mt-muted mt-small">{f.words.length}개</span></h2></div>
            <div className="mt-chips mt-mb-3">
              {f.words.map((w) => <span key={w} className="mt-chip">{w}<button className="mt-chip__x" onClick={() => f.removeWord(w)} aria-label={`${w} 삭제`}>×</button></span>)}
              {f.words.length === 0 && <span className="mt-muted">아직 없어요</span>}
            </div>
            <form className="mt-toolbar mt-toolbar--flat" onSubmit={(e) => { e.preventDefault(); add(); }}>
              <input className="mt-input mt-input--md" placeholder="예: 선입금, 투자" value={word} onChange={(e) => setWord(e.target.value)} aria-label="금지어" />
              <button className="mt-btn mt-btn--primary">추가</button>
            </form>
          </div>

          <div className="mt-card mt-section">
            <div className="mt-section__title"><h2>걸렸을 때</h2></div>
            <div className="mt-choice">
              <label className={f.action === 'BLOCK' ? 'is-on' : ''}><input type="radio" name="act" checked={f.action === 'BLOCK'} onChange={() => f.setAction('BLOCK')} />보내기 막기</label>
              <label className={f.action === 'MASK' ? 'is-on' : ''}><input type="radio" name="act" checked={f.action === 'MASK'} onChange={() => f.setAction('MASK')} />*** 로 가리고 보내기</label>
            </div>
            <p className="mt-muted mt-small mt-mt-3">막기 : 보낸 사람에게 「보낼 수 없는 내용이 있어요」 안내 · 가리기 : 걸린 부분만 *** 로 바꿔 보냄</p>
          </div>
        </div>

        <div className="mt-grid">
          <div className="mt-card mt-section">
            <div className="mt-section__title"><h2>시험해 보기</h2></div>
            <div className="mt-chips mt-mb-3">{SAMPLES.map((s) => <button key={s} className={`mt-chip${test === s ? ' is-on' : ''}`} onClick={() => setTest(s)}>{s.length > 14 ? s.slice(0, 14) + '…' : s}</button>)}</div>
            <textarea className="mt-textarea" value={test} onChange={(e) => setTest(e.target.value)} aria-label="시험할 메시지" />
            <div className={`mt-filter-result${result.hits.length ? ' is-hit' : ''}`}>
              {result.hits.length
                ? <><b>{f.action === 'BLOCK' ? '보낼 수 없어요' : '가려서 보내요'}</b><span>{result.hits.join(' · ')}</span>{f.action === 'MASK' && <span className="mt-filter-result__masked">“{result.masked}”</span>}</>
                : <><b>보낼 수 있어요</b><span>걸린 규칙이 없어요</span></>}
            </div>
          </div>

          <div className="mt-card mt-section">
            <div className="mt-section__title"><h2>최근 막힌 기록</h2><span className="mt-muted mt-small">내용은 남기지 않아요</span></div>
            {logs.length === 0 ? <div className="mt-empty">아직 없어요 — 앱 대화방에서 번호를 보내 보세요</div> : (
              <div className="mt-timeline">
                {logs.slice(0, 8).map((l) => {
                  const m = members.find((x) => x.id === l.memberId);
                  return (
                    <div key={l.id} className="mt-who mt-who--between">
                      <Link to={`/admin/members/${l.memberId}`} className="mt-who"><Avatar photo={m?.photos[0]} size={32} /><span><b>{m?.nickname ?? l.memberId}</b><small>{l.hits.join(' · ')}</small></span></Link>
                      <span className="mt-who"><span className={`mt-badge ${l.action === 'BLOCK' ? 'mt-badge--danger' : 'mt-badge--warning'}`}>{l.action === 'BLOCK' ? '막음' : '가림'}</span><span className="mt-muted mt-small">{fromNow(l.at)}</span></span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
      {del && (
        <Modal title={`「${del.label}」 규칙을 지울까요?`} onClose={() => setDel(null)}
          footer={<><button className="mt-btn" onClick={() => setDel(null)}>취소</button><button className="mt-btn mt-btn--danger" onClick={() => { f.removeRule(del.id); toast(`「${del.label}」 규칙을 지웠어요.`); setDel(null); }}>지우기</button></>}>
          <p className="mt-sub">{isBuiltin(del) ? '기본 규칙이에요. 지우면 이 내용이 대화에서 그대로 오갈 수 있어요 — 잠깐 멈추려면 끄기를 쓰세요. 「기본 규칙 되돌리기」 로 다시 넣을 수 있어요.' : '지우면 앱에 바로 반영돼요.'}</p>
        </Modal>
      )}
    </>
  );
}
