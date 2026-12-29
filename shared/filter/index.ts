/**
 * 금지어 · 연락처 거르기 — 관리자가 정하고(관리자 웹 › 금지어 설정) 앱 대화방이 보내기 전에 검사한다.
 * 프로토타입: 관리자 설정은 브라우저 localStorage(FILTER_STORAGE_KEY)에 저장되고 같은 주소의 앱이 읽는다.
 * 본 개발: 서버가 메시지를 받을 때 한 번 더 검사한다 (앱 검사만 믿지 않음).
 */

export type FilterAction = 'BLOCK' | 'MASK';

/** 기본 규칙 (코드로 찾는 것) — 지워도 「기본 규칙 되돌리기」 로 다시 넣을 수 있다 */
export type BuiltinRuleId = 'phone' | 'account' | 'email' | 'url' | 'messenger';
/** 관리자가 더한 규칙 — WORDS: 단어 묶음(띄어쓰기 · 대소문자 무시) · PATTERN: 정규식(고급) */
export type CustomRuleKind = 'WORDS' | 'PATTERN';

export interface FilterRule {
  /** 기본 규칙은 BuiltinRuleId, 더한 규칙은 r-… */
  id: string;
  label: string;
  desc: string;
  on: boolean;
  /** 없으면 기본 규칙 */
  kind?: CustomRuleKind;
  /** WORDS 의 단어들 */
  values?: string[];
  /** PATTERN 의 정규식 (대소문자 무시) */
  pattern?: string;
}

export const BUILTIN_RULE_IDS: BuiltinRuleId[] = ['phone', 'account', 'email', 'url', 'messenger'];
export const isBuiltin = (r: FilterRule) => !r.kind;
export const CUSTOM_RULE_KINDS: Record<CustomRuleKind, { label: string; hint: string }> = {
  WORDS: { label: '단어 묶음', hint: '쉼표로 여러 개 — 예: 선입금, 입금 먼저, 보증금 (띄어쓰기 · 대소문자 무시)' },
  PATTERN: { label: '패턴 (정규식 · 고급)', hint: '예: \\d{3,4}-?\\d{4} — 잘못 쓰면 평범한 대화도 막혀요. 시험해 보기로 꼭 확인' },
};

/** 더할 규칙 검사 — 문제가 있으면 안내 문구, 없으면 null */
export function validateCustomRule(kind: CustomRuleKind, label: string, value: string, rules: FilterRule[]): string | null {
  if (!label.trim()) return '규칙 이름을 적어 주세요';
  if (label.trim().length > 20) return '규칙 이름은 20자까지예요';
  if (rules.some((r) => r.label === label.trim())) return '같은 이름의 규칙이 있어요';
  if (!value.trim()) return kind === 'WORDS' ? '단어를 하나 이상 적어 주세요' : '패턴을 적어 주세요';
  if (value.length > 200) return '200자까지 적을 수 있어요';
  if (kind === 'PATTERN') {
    try {
      const re = new RegExp(value, 'i');
      if (re.test('')) return '빈 글에도 걸리는 패턴이에요 — 모든 메시지가 막혀요';
      if (re.test('안녕하세요 반가워요')) return '평범한 인사에도 걸리는 패턴이에요';
    } catch {
      return '정규식 형식이 맞지 않아요';
    }
  }
  return null;
}

export function makeCustomRule(kind: CustomRuleKind, label: string, value: string): FilterRule {
  const id = `r-${Date.now().toString(36)}`;
  if (kind === 'WORDS') {
    const values = [...new Set(value.split(/[,\n]/).map((x) => x.trim()).filter(Boolean))];
    return { id, label: label.trim(), desc: values.join(' · '), on: true, kind, values };
  }
  return { id, label: label.trim(), desc: `패턴 ${value}`, on: true, kind, pattern: value };
}

export interface FilterSettings {
  rules: FilterRule[];
  /** 관리자가 더한 단어 — 띄어쓰기 · 대소문자 무시하고 찾는다 */
  words: string[];
  action: FilterAction;
}

export const FILTER_STORAGE_KEY = 'meeting-filter-v1';

export const DEFAULT_FILTER: FilterSettings = {
  rules: [
    { id: 'phone', label: '전화번호', desc: '010-1234-5678 · 1234-5678(앞자리 빼기) · 02-123-4567 · 공일공… 처럼 띄우거나 한글로 써도 찾아요 (가격 · 날짜는 빼요)', on: true },
    { id: 'account', label: '계좌번호', desc: '숫자 10~14자리 (띄어쓰기 · 하이픈 무시)', on: true },
    { id: 'email', label: '이메일', desc: 'abc@mail.com', on: true },
    { id: 'url', label: '링크', desc: 'http · www · .com · .kr · 오픈채팅 주소', on: true },
    { id: 'messenger', label: '외부 메신저 아이디', desc: '카톡 · 오픈채팅 · 텔레그램 · 인스타 · 라인 · DM', on: true },
  ],
  words: ['계좌', '송금', '투자 수익', '선입금'],
  action: 'BLOCK',
};

const MESSENGER = ['카톡', '카카오톡', 'kakao', 'katalk', '오픈채팅', '오픈톡', '텔레그램', 'telegram', '텔레', '인스타', 'insta', '라인아이디', 'lineid', '디엠', 'dm주세요', '아이디알려'];
const KOR_DIGIT: Record<string, string> = { 공: '0', 영: '0', 일: '1', 이: '2', 삼: '3', 사: '4', 오: '5', 육: '6', 칠: '7', 팔: '8', 구: '9' };

/** 띄어쓰기 · 하이픈 · 점 지우고 소문자 + 숫자 · 한글 숫자가 섞여 7자 이상 이어지면 숫자로 (010 일이삼사 5678 도) */
function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\s\-._·,/|()[\]]+/g, '')
    .replace(/[0-9공영일이삼사오육칠팔구]{7,}/g, (m) => [...m].map((c) => KOR_DIGIT[c] ?? c).join(''));
}

/** 숫자 뒤에 오면 전화번호가 아닌 것 (가격 · 날짜 · 개수 · 거리 …) */
const UNIT_AFTER = /^(원|만|천|억|년|월|일|개|명|살|세|시|분|초|km|cm|kg|%)/;
/** 8자리 날짜 (20261224) */
const DATE8 = /^(19|20)\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])$/;

/**
 * 전화번호 찾기 (normalize 한 글에서)
 *   - 휴대폰 01X + 7~8자리 · 지역번호 02 / 0XX + 7~8자리
 *   - 앞자리를 뺀 7~8자리 숫자 (1234-5678 · 123 4567) — 뒤에 원 · 년 · 개 같은 단위가 붙거나 날짜 모양이면 뺀다
 */
export function hasPhone(n: string): boolean {
  if (/01[016789]\d{7,8}/.test(n) || /0(2|[3-6][1-5])\d{7,8}/.test(n)) return true;
  for (const m of n.matchAll(/\d+/g)) {
    const d = m[0];
    const at = m.index ?? 0;
    if (d.length < 7 || d.length > 8) continue;
    if (/[₩$]/.test(n[at - 1] ?? '')) continue;
    if (UNIT_AFTER.test(n.slice(at + d.length))) continue;
    if (d.length === 8 && DATE8.test(d)) continue;
    return true;
  }
  return false;
}

export interface FilterResult {
  /** 걸린 규칙 · 단어 이름 */
  hits: string[];
  /** MASK 일 때 보낼 글 */
  masked: string;
}

export function checkMessage(text: string, s: FilterSettings = DEFAULT_FILTER): FilterResult {
  const n = normalize(text);
  const on = new Set(s.rules.filter((r) => r.on).map((r) => r.id));
  const hits: string[] = [];
  const phone = hasPhone(n);
  if (on.has('phone') && phone) hits.push('전화번호');
  if (on.has('account') && !phone && /\d{10,14}/.test(n)) hits.push('계좌번호');
  const EMAIL = /[\w.+-]+@[\w-]+\.[a-z.]{2,}/gi;
  if (on.has('email') && EMAIL.test(text)) hits.push('이메일');
  if (on.has('url') && /(https?:\/\/|www\.|\.(com|kr|net|io|me)\b|open\.kakao)/i.test(text.replace(EMAIL, ''))) hits.push('링크');
  if (on.has('messenger') && MESSENGER.some((w) => n.includes(w))) hits.push('외부 메신저');
  // 관리자가 더한 규칙
  const custom = s.rules.filter((r) => r.on && r.kind);
  const customWords: string[] = [];
  const customPatterns: RegExp[] = [];
  custom.forEach((r) => {
    if (r.kind === 'WORDS') {
      const vs = (r.values ?? []).filter((w) => w.trim());
      if (vs.some((w) => n.includes(normalize(w)))) hits.push(r.label);
      customWords.push(...vs);
    } else if (r.pattern) {
      try {
        const re = new RegExp(r.pattern, 'gi');
        if (re.test(text)) hits.push(r.label);
        customPatterns.push(new RegExp(r.pattern, 'gi'));
      } catch { /* 잘못된 패턴은 건너뛴다 (추가할 때 검사함) */ }
    }
  });
  s.words.forEach((w) => { if (w.trim() && n.includes(normalize(w))) hits.push(`금지어 「${w}」`); });

  let masked = text;
  if (hits.length) {
    masked = masked
      .replace(/(?:[\d공영일이삼사오육칠팔구][\s\-.]*){7,}/g, '***')
      .replace(/[\w.+-]+@[\w-]+\.[a-z.]{2,}/gi, '***')
      .replace(/(https?:\/\/\S+|www\.\S+|\S+\.(com|kr|net|io|me)\S*)/gi, '***');
    customPatterns.forEach((re) => { masked = masked.replace(re, '***'); });
    [...MESSENGER, ...s.words, ...customWords].forEach((w) => {
      if (!w.trim()) return;
      masked = masked.replace(new RegExp(w.replace(/\s+/g, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&').split('').join('\\s*'), 'gi'), '***');
    });
  }
  return { hits, masked };
}

/** 웹에서 관리자 설정 읽기 (zustand persist 모양 { state: FilterSettings }) — 없으면 기본값 */
export function readFilterFromStorage(): FilterSettings {
  try {
    if (typeof localStorage === 'undefined') return DEFAULT_FILTER;
    const raw = localStorage.getItem(FILTER_STORAGE_KEY);
    const st = raw ? JSON.parse(raw).state : null;
    return st && Array.isArray(st.rules) ? { rules: st.rules, words: st.words ?? [], action: st.action ?? 'BLOCK' } : DEFAULT_FILTER;
  } catch {
    return DEFAULT_FILTER;
  }
}
