/**
 * 앱 데이터 (예시) — 회원 · 매칭 · 메시지 · 신고 · 좋아요 · 차단.
 * 웹에서는 localStorage 에 저장돼 시연 홈의 두 화면(user1 · user2)이 같은 데이터를 본다.
 * 좋아요는 요청 — 받은 사람이 OK 해야 대화방이 열린다 (예시 상대 일부는 몇 초 뒤 OK 하는 척한다).
 * 가입하면 48시간 외모 평가 기간 — 이성들이 1~5점을 주고, 끝나면 평균 점수가 비슷한 사람끼리 먼저 보인다.
 * 백엔드를 붙이면 이 저장소 대신 api/ 가 서버를 부른다.
 */
import { useMemo } from 'react';
import { create } from 'zustand';
import { isBannedPhone, phoneKeyOf, statusOf } from '@/lib/sanctions';
import { phoneKey } from '@shared/safety';
import { persist } from 'zustand/middleware';
import type { Rating, LikeRequest, LookingFor, Match, MatchType, Member, Message, ProfilePrompt, Report, ReportReason } from '@shared/types';
import { DEFAULT_MATCH_SETTINGS, REPORT_EVIDENCE_MAX, REVIEW_HOURS, SCORE_GAP_STEPS, avgScore, commonInterests, matchRank, profileCheck, type AuthProvider } from '@shared/constants';
import { DEMO_ACCOUNTS, MOCK_LIKE_REQUESTS, MOCK_MATCHES, MOCK_MEMBERS, MOCK_MESSAGES, MOCK_RATINGS, type InquiryCategory } from '@shared/mocks';
import { APP_CONFIG } from '@/config';
import { appStorage, onExternalChange } from '@/lib/storage';
import { nowIso } from '@/lib/time';
import { getPricing } from '@/lib/pricing';

const uid = (p: string) => `${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

/** 예시 상대 중 내 좋아요를 몇 초 뒤 OK 해 주는 사람 (나머지는 대기로 남는다) */
const LIKES_BACK = new Set(['m-002', 'm-004', 'm-010', 'm-012', 'm-001', 'm-003', 'm-005']);

const AUTO_REPLIES = [
  '안녕하세요! 반가워요',
  '프로필 보고 관심사가 비슷해서 좋았어요',
  '주말엔 보통 뭐 하세요?',
  'ㅎㅎ 저도 그거 좋아해요!',
  '혹시 근처에 자주 가는 카페 있어요?',
];

export interface ProfilePatch {
  intro?: string;
  interests?: string[];
  nickname?: string;
  lookingFor?: LookingFor;
  mbti?: string;
  drinking?: string;
  smoking?: string;
  religion?: string;
  education?: string;
  heightCm?: number;
  job?: string;
  prompts?: ProfilePrompt[];
  photos?: Member['photos'];
}

/** 금지어에 걸려 못 보낸 기록 — 내용은 남기지 않고 누가 · 어떤 규칙인지만 (관리자 금지어 화면이 읽는다) */
export interface FilterLog {
  id: string;
  memberId: string;
  roomId: string;
  hits: string[];
  action: 'BLOCK' | 'MASK';
  at: string;
}

export type LikeResult = { status: 'SENT' } | { status: 'MATCHED'; room: Match } | { status: 'NEED_PROFILE' } | { status: 'NO_QUOTA' };

/** 이 기기에서 가입한 계정 (예시 — 비밀번호를 그대로 저장한다. 본 개발에서는 서버 · 해시) */
export interface LocalAccount {
  provider: AuthProvider;
  /** ID 가입은 아이디, 소셜은 provider 이름 (기기당 하나) */
  key: string;
  password?: string;
  memberId: string;
}

export interface SignupInput {
  provider: AuthProvider;
  loginId?: string;
  password?: string;
  nickname: string;
  gender: 'F' | 'M';
  age: number;
  photoCount: number;
  intro: string;
  interests: string[];
  phoneVerified: boolean;
  /** 본인 인증한 휴대폰 (숫자만) — 키 · 끝 4자리만 저장 */
  phone?: string;
}

interface DataState {
  members: Member[];
  matches: Match[];
  messages: Message[];
  /** 앱에서 만든 신고 (관리자 웹이 읽는다) */
  reports: Report[];
  likes: Record<string, string[]>;
  passes: Record<string, string[]>;
  blocks: Record<string, string[]>;
  profilePatch: Record<string, ProfilePatch>;
  notify: Record<string, { message: boolean; match: boolean; preview: boolean }>;
  likeRequests: LikeRequest[];
  filterLogs: FilterLog[];
  accounts: LocalAccount[];
  ratings: Rating[];
  /** 충전한 하트 · 랜덤 연결 (안 쓰면 계속 남는다) */
  wallet: Record<string, { hearts: number; random: number }>;
  /** 오늘 쓴 무료 사용량 (본 개발 : 매일 0시에 초기화) */
  freeUsed: Record<string, { likes: number; random: number }>;
  purchases: { id: string; memberId: string; packId: string; price: number; at: string }[];
  /** 남은 사용량 — 무료(오늘) + 충전분 */
  quota: (me: string) => { freeLikes: number; hearts: number; likesLeft: number; freeRandom: number; tickets: number; randomLeft: number };
  /** 랜덤 연결 1회 쓰기 (무료 먼저, 다음 충전분) — 남은 게 없으면 false */
  useRandom: (me: string) => boolean;
  buyPack: (me: string, packId: string) => void;

  /** 외모 평가 상태 — 평가 기간 중이면 inReview (점수는 아직 확정 전) */
  scoreOf: (id: string) => { score?: number; count: number; inReview: boolean; reviewUntil?: string };
  /** 내가 평가할 이성 (평가 기간 중 · 아직 안 준 사람) */
  toRate: (me: string) => Member[];
  rate: (me: string, target: string, score: Rating['score']) => void;
  /** 시연용 — 평가 기간을 바로 끝내고 예시 평가로 점수를 확정한다 */
  finishReview: (id: string) => void;

  signup: (input: SignupInput) => string;
  /** 가입 전 휴대폰 확인 — 영구 정지된 번호 · 이미 쓰는 번호면 막는다 (한 번호 한 계정) */
  phoneCheck: (digits: string) => 'OK' | 'BANNED' | 'USED';
  findAccount: (provider: AuthProvider, key: string, password?: string) => string | null;
  /** 아이디 · 비밀번호 확인 (예시 계정 + 이 기기에서 가입한 아이디 계정) → 회원 id */
  checkPassword: (loginId: string, password: string) => string | null;
  /** 비밀번호를 바꿀 수 있는 아이디인가 (간편 로그인 계정은 비밀번호 없음) */
  hasIdAccount: (loginId: string) => boolean;
  /** 비밀번호 바꾸기 (찾기 · 변경 공통) */
  setPassword: (loginId: string, next: string) => void;
  /** 내 로그인 방식 · 아이디 */
  authOf: (memberId: string) => { provider: AuthProvider; loginId?: string };
  /** 예시 계정 비밀번호를 바꾼 것 (예시 — 본 개발은 서버 해시) */
  pwOverride: Record<string, string>;
  /** 프로필 수정분까지 합친 회원 */
  memberOf: (id: string) => Member | undefined;
  /** 자기소개를 썼는지 — 안 썼으면 매칭 불가 */
  canMatch: (id: string) => boolean;

  candidates: (me: string) => Member[];
  roomsOf: (me: string) => Match[];
  like: (me: string, target: string) => LikeResult;
  respond: (me: string, requestId: string, ok: boolean) => Match | null;
  incoming: (me: string) => LikeRequest[];
  outgoing: (me: string) => LikeRequest[];
  /** 보낸 좋아요 취소 — 상대 목록 · 알림에서 사라지고, 쓴 하트는 돌려주지 않는다 */
  cancelLike: (me: string, requestId: string) => boolean;
  logFilter: (me: string, roomId: string, hits: string[], action: 'BLOCK' | 'MASK') => void;
  pass: (me: string, target: string) => void;
  createMatch: (me: string, target: string, type: MatchType) => Match;
  randomPick: (me: string) => Member | null;
  /** 랜덤으로 만난 사람에게 좋아요 요청 (랜덤 횟수는 찾을 때 이미 씀) — 상대가 OK 해야 대화방 */
  randomLike: (me: string, target: string) => LikeResult;
  send: (me: string, roomId: string, m: Pick<Message, 'kind' | 'text' | 'media'>) => void;
  markRead: (me: string, roomId: string) => void;
  leave: (me: string, roomId: string) => void;
  block: (me: string, target: string) => void;
  unblock: (me: string, target: string) => void;
  /** attach = 최근 대화를 근거로 첨부 (신고자 동의) — 운영팀은 첨부된 것만 본다 */
  report: (me: string, target: string, reason: ReportReason, detail: string, roomId?: string, attach?: boolean) => void;
  patchProfile: (me: string, patch: ProfilePatch) => void;
  setNotify: (me: string, key: 'message' | 'match' | 'preview', v: boolean) => void;
  /** 1:1 상담 — 답변은 관리자가 단다 (lib/support 가 합쳐 읽음) */
  inquiries: Inquiry[];
  ask: (me: string, category: InquiryCategory, title: string, body: string) => void;
  /** 알림 — 마지막으로 알림 화면을 본 시각 (이후 것만 「새 알림」) */
  notiSeenAt: Record<string, string>;
  seeNotifications: (me: string) => void;
  /** 읽은 공지 */
  noticeRead: Record<string, string[]>;
  readNotice: (me: string, id: string) => void;
  reset: () => void;
}

export interface Inquiry {
  id: string;
  memberId: string;
  category: InquiryCategory;
  title: string;
  body: string;
  at: string;
  status: 'WAIT' | 'DONE';
  answer?: string;
  answeredAt?: string;
}

const initial = () => ({
  members: MOCK_MEMBERS,
  matches: MOCK_MATCHES,
  messages: MOCK_MESSAGES,
  reports: [] as Report[],
  likes: {} as Record<string, string[]>,
  passes: {} as Record<string, string[]>,
  blocks: {} as Record<string, string[]>,
  profilePatch: {} as Record<string, ProfilePatch>,
  notify: {} as Record<string, { message: boolean; match: boolean; preview: boolean }>,
  likeRequests: MOCK_LIKE_REQUESTS,
  filterLogs: [] as FilterLog[],
  accounts: [] as LocalAccount[],
  ratings: MOCK_RATINGS,
  wallet: {} as Record<string, { hearts: number; random: number }>,
  freeUsed: {} as Record<string, { likes: number; random: number }>,
  purchases: [] as { id: string; memberId: string; packId: string; price: number; at: string }[],
  inquiries: [] as Inquiry[],
  notiSeenAt: {} as Record<string, string>,
  noticeRead: {} as Record<string, string[]>,
  pwOverride: {} as Record<string, string>,
});

export const useData = create<DataState>()(
  persist(
    (set, get) => {
      /** 사용량 차감 — 무료가 남았으면 무료, 아니면 충전분 (하트 · 랜덤) */
      const spend = (me: string, kind: 'likes' | 'random', free: boolean) =>
        set((s) => {
          if (free) {
            const fu = s.freeUsed[me] ?? { likes: 0, random: 0 };
            return { freeUsed: { ...s.freeUsed, [me]: { ...fu, [kind]: fu[kind] + 1 } } };
          }
          const w = s.wallet[me] ?? { hearts: 0, random: 0 };
          const key = kind === 'likes' ? 'hearts' : 'random';
          return { wallet: { ...s.wallet, [me]: { ...w, [key]: Math.max(0, w[key] - 1) } } };
        });
      return ({
      ...initial(),

      signup: (input) => {
        const id = uid('m-new');
        const now = nowIso();
        const PAL: [string, string][] = [['#FF9A8B', '#FF6A88'], ['#FBC2EB', '#A6C1EE'], ['#F6D365', '#FDA085'], ['#84FAB0', '#8FD3F4'], ['#E0C3FC', '#8EC5FC'], ['#FFECD2', '#FCB69F']];
        const m: Member = {
          id,
          loginId: input.loginId ?? `${input.provider.toLowerCase()}-${id.slice(-4)}`,
          nickname: input.nickname.trim(),
          gender: input.gender,
          age: input.age,
          region: '서울 마포구 서교동',
          distanceKm: 0,
          intro: input.intro.trim(),
          interests: input.interests,
          photos: Array.from({ length: input.photoCount }, (_, i) => ({ id: `${id}-p${i}`, colors: PAL[i % PAL.length], label: i === 0 ? input.nickname.trim().slice(0, 1) : '' })),
          verified: { phone: input.phoneVerified, photo: false },
          ...(input.phone ? { phoneKey: phoneKey(input.phone), phoneTail: input.phone.slice(-4) } : {}),
          // 외모 평가 48시간은 사진 3장 + 자기소개를 채운 순간 시작한다 (patchProfile)
          scoreCount: 0,
          status: 'ACTIVE',
          joinedAt: now,
          lastActiveAt: now,
          online: true,
          reportCount: 0,
        };
        const key = input.provider === 'ID' ? (input.loginId ?? '').trim() : input.provider;
        set((s) => ({ members: [...s.members, m], accounts: [...s.accounts.filter((a) => !(a.provider === input.provider && a.key === key)), { provider: input.provider, key, password: input.password, memberId: id }] }));
        return id;
      },

      phoneCheck: (digits) => {
        const key = phoneKey(digits);
        const members = get().members;
        if (isBannedPhone(key, members)) return 'BANNED';
        if (members.some((m) => phoneKeyOf(m) === key && statusOf(m) !== 'WITHDRAWN')) return 'USED';
        return 'OK';
      },

      findAccount: (provider, key, password) => {
        const a = get().accounts.find((x) => x.provider === provider && x.key === key.trim());
        if (!a) return null;
        if (provider === 'ID' && a.password !== password) return null;
        return a.memberId;
      },

      checkPassword: (loginId, password) => {
        const id = loginId.trim();
        const demo = DEMO_ACCOUNTS.find((a) => a.role === 'USER' && a.loginId === id);
        if (demo) return (get().pwOverride[id] ?? demo.password) === password ? demo.memberId ?? null : null;
        return get().findAccount('ID', id, password);
      },
      hasIdAccount: (loginId) => {
        const id = loginId.trim();
        return DEMO_ACCOUNTS.some((a) => a.role === 'USER' && a.loginId === id) || get().accounts.some((a) => a.provider === 'ID' && a.key === id);
      },
      setPassword: (loginId, next) => {
        const id = loginId.trim();
        if (DEMO_ACCOUNTS.some((a) => a.role === 'USER' && a.loginId === id)) set((s) => ({ pwOverride: { ...s.pwOverride, [id]: next } }));
        else set((s) => ({ accounts: s.accounts.map((a) => (a.provider === 'ID' && a.key === id ? { ...a, password: next } : a)) }));
      },
      authOf: (memberId) => {
        const demo = DEMO_ACCOUNTS.find((a) => a.memberId === memberId);
        if (demo) return { provider: 'ID', loginId: demo.loginId };
        const a = get().accounts.find((x) => x.memberId === memberId);
        return a ? { provider: a.provider, loginId: a.provider === 'ID' ? a.key : undefined } : { provider: 'ID' };
      },

      memberOf: (id) => {
        const m = get().members.find((x) => x.id === id);
        const p = get().profilePatch[id];
        return m && p ? { ...m, ...p } : m;
      },

      canMatch: (id) => profileCheck(get().memberOf(id)).ready && !get().scoreOf(id).inReview,

      scoreOf: (id) => {
        const m = get().members.find((x) => x.id === id);
        if (!m) return { count: 0, inReview: false };
        const mine = get().ratings.filter((r) => r.target === id);
        const inReview = !!m.reviewUntil && new Date(m.reviewUntil).getTime() > Date.now();
        // 평가 기간이 끝났으면 받은 평가의 평균으로 확정 (예시 회원은 미리 정한 점수)
        const score = m.score ?? (inReview ? undefined : avgScore(mine.map((r) => r.score)));
        return { score, count: Math.max(m.scoreCount ?? 0, mine.length), inReview, reviewUntil: m.reviewUntil };
      },

      toRate: (me) => {
        const s = get();
        const self = s.members.find((m) => m.id === me);
        if (!self) return [];
        const done = new Set(s.ratings.filter((r) => r.rater === me).map((r) => r.target));
        return s.members.filter((m) => m.id !== me && m.gender !== self.gender && statusOf(m) === 'ACTIVE' && !done.has(m.id) && get().scoreOf(m.id).inReview && profileCheck(get().memberOf(m.id)).ready);
      },

      rate: (me, target, score) => set((s) => ({ ratings: [...s.ratings.filter((r) => !(r.rater === me && r.target === target)), { target, rater: me, score, at: nowIso() }] })),

      finishReview: (id) => {
        const s = get();
        const m = s.members.find((x) => x.id === id);
        if (!m) return;
        // 예시 평가 12개를 채워 평균을 낸다 (실제로는 이성 회원들이 48시간 동안 준 평가)
        const raters = s.members.filter((x) => x.gender !== m.gender && x.id !== id).map((x) => x.id);
        const have = new Set(s.ratings.filter((r) => r.target === id).map((r) => r.rater));
        const fill = raters.filter((r) => !have.has(r)).slice(0, Math.max(0, 12 - have.size)).map((rater, i) => ({ target: id, rater, score: ([4, 3, 4, 5, 3, 4] as const)[i % 6], at: nowIso() }));
        const all = [...s.ratings.filter((r) => r.target === id), ...fill];
        const score = avgScore(all.map((r) => r.score));
        set((st) => ({
          ratings: [...st.ratings, ...fill],
          members: st.members.map((x) => (x.id === id ? { ...x, reviewUntil: new Date(Date.now() - 1000).toISOString(), score, scoreCount: all.length } : x)),
        }));
      },

      candidates: (me) => {
        const s = get();
        const self = s.members.find((m) => m.id === me);
        if (!self || !get().canMatch(me)) return [];
        const exclude = new Set([
          me,
          ...(s.likes[me] ?? []),
          ...(s.passes[me] ?? []),
          ...(s.blocks[me] ?? []),
          ...Object.entries(s.blocks).filter(([, v]) => v.includes(me)).map(([k]) => k),
          ...s.matches.filter((x) => x.memberIds.includes(me)).flatMap((x) => x.memberIds),
          // 주고받은 좋아요 요청 상대 (받은 좋아요는 「받은 좋아요」에서 OK)
          ...s.likeRequests.filter((r) => r.from === me || r.to === me).flatMap((r) => [r.from, r.to]),
        ]);
        // 자기소개 없는 회원 · 평가 기간 중인 회원은 남에게도 안 보인다
        const pool = s.members.filter((m) => m.gender !== self.gender && statusOf(m) === 'ACTIVE' && !exclude.has(m.id) && m.distanceKm <= DEFAULT_MATCH_SETTINGS.autoExpandKm && get().canMatch(m.id));
        // 점수 매칭 — 내 점수 ±1 안에서 먼저, 3명이 안 되면 ±1.5 → 전체로 넓힌다
        const my = get().scoreOf(me).score;
        const gapOf = (m: Member) => (my === undefined || m.score === undefined ? 0 : Math.abs(my - m.score));
        const step = SCORE_GAP_STEPS.find((g) => pool.filter((m) => gapOf(m) <= g).length >= 3) ?? SCORE_GAP_STEPS[SCORE_GAP_STEPS.length - 1];
        return pool.filter((m) => gapOf(m) <= step).sort((a, b) => matchRank(my, self.interests, a) - matchRank(my, self.interests, b));
      },

      roomsOf: (me) =>
        get()
          .matches.filter((m) => m.memberIds.includes(me) && !(m.status === 'LEFT' && m.leftBy === me))
          .sort((a, b) => (b.lastMessageAt ?? b.createdAt).localeCompare(a.lastMessageAt ?? a.createdAt)),

      like: (me, target) => {
        if (!get().canMatch(me)) return { status: 'NEED_PROFILE' };
        const q = get().quota(me);
        if (q.likesLeft === 0) return { status: 'NO_QUOTA' };
        spend(me, 'likes', q.freeLikes > 0);
        set((s) => ({ likes: { ...s.likes, [me]: [...(s.likes[me] ?? []), target] } }));
        // 상대가 이미 나에게 좋아요를 보냈다면 = 둘 다 OK → 바로 대화방
        const back = get().likeRequests.find((r) => r.from === target && r.to === me && r.status === 'PENDING');
        if (back) return { status: 'MATCHED', room: get().respond(me, back.id, true)! };
        const req: LikeRequest = { id: uid('lk'), from: me, to: target, createdAt: nowIso(), status: 'PENDING' };
        set((s) => ({ likeRequests: [req, ...s.likeRequests] }));
        // 예시 상대(로그인 계정이 아닌 회원) 일부는 몇 초 뒤 OK — 실제로는 상대가 앱에서 누른다
        const t = get().members.find((m) => m.id === target);
        if (t && !t.loginId && LIKES_BACK.has(target)) setTimeout(() => get().respond(target, req.id, true), 5000);
        return { status: 'SENT' };
      },

      respond: (me, requestId, ok) => {
        const r = get().likeRequests.find((x) => x.id === requestId && x.to === me && x.status === 'PENDING');
        if (!r || (ok && !get().canMatch(me))) return null;
        set((s) => ({ likeRequests: s.likeRequests.map((x) => (x.id === requestId ? { ...x, status: ok ? 'ACCEPTED' : 'DECLINED', respondedAt: nowIso() } : x)) }));
        return ok ? get().createMatch(r.from, r.to, r.via ?? 'NEARBY') : null;
      },

      incoming: (me) => get().likeRequests.filter((r) => r.to === me && r.status === 'PENDING' && !(get().blocks[me] ?? []).includes(r.from)),
      outgoing: (me) => get().likeRequests.filter((r) => r.from === me && r.status === 'PENDING'),
      cancelLike: (me, requestId) => {
        const r = get().likeRequests.find((x) => x.id === requestId && x.from === me && x.status === 'PENDING');
        if (!r) return false;
        set((s) => ({ likeRequests: s.likeRequests.map((x) => (x.id === requestId ? { ...x, status: 'CANCELED' as const, respondedAt: nowIso() } : x)) }));
        return true;
      },

      quota: (me) => {
        const s = get();
        const fu = s.freeUsed[me] ?? { likes: 0, random: 0 };
        const w = s.wallet[me] ?? { hearts: 0, random: 0 };
        // 무료 사용량은 관리자 요금 설정을 따른다
        const free = getPricing().free;
        const freeLikes = Math.max(0, free.likes - fu.likes);
        const freeRandom = Math.max(0, free.random - fu.random);
        return { freeLikes, hearts: w.hearts, likesLeft: freeLikes + w.hearts, freeRandom, tickets: w.random, randomLeft: freeRandom + w.random };
      },
      useRandom: (me) => {
        const q = get().quota(me);
        if (q.randomLeft <= 0) return false;
        spend(me, 'random', q.freeRandom > 0);
        return true;
      },
      buyPack: (me, packId) => {
        const p = getPricing().packs.find((x) => x.id === packId && x.active);
        if (!p) return;
        set((s) => {
          const w = s.wallet[me] ?? { hearts: 0, random: 0 };
          return {
            wallet: { ...s.wallet, [me]: { ...w, [p.kind]: w[p.kind] + p.amount } },
            purchases: [{ id: uid('pay'), memberId: me, packId, price: p.price, at: nowIso() }, ...s.purchases],
          };
        });
      },

      logFilter: (me, roomId, hits, action) =>
        set((s) => ({ filterLogs: [{ id: uid('fl'), memberId: me, roomId, hits, action, at: nowIso() }, ...s.filterLogs].slice(0, 100) })),

      pass: (me, target) => set((s) => ({ passes: { ...s.passes, [me]: [...(s.passes[me] ?? []), target] } })),

      createMatch: (me, target, type) => {
        const s = get();
        const meM = s.members.find((m) => m.id === me);
        const t = s.members.find((m) => m.id === target);
        const common = meM && t ? commonInterests(meM.interests, t.interests) : [];
        const room: Match = { id: uid('r'), type, memberIds: [me, target], createdAt: nowIso(), status: 'ACTIVE', messageCount: 0, lastMessageAt: nowIso() };
        const sys: Message = {
          id: uid('m'),
          roomId: room.id,
          senderId: 'system',
          kind: 'SYSTEM',
          text: type === 'NEARBY' ? `좋아요를 서로 OK 해서 대화가 시작됐어요.${common.length ? ` 공통 관심사 ${common.length}개` : ''}` : '랜덤으로 연결됐어요. 가볍게 인사해 보세요 👋',
          sentAt: nowIso(),
          read: true,
        };
        set((st) => ({ matches: [room, ...st.matches], messages: [...st.messages, sys] }));
        return room;
      },

      randomPick: (me) => {
        // 접속 여부와 상관없이 — 이미 요청을 보낸 사람은 빼고 (좋아요 요청 → 상대 OK 방식이라 접속 중일 필요 없음)
        const sent = new Set(get().likeRequests.filter((r) => r.from === me).map((r) => r.to));
        const list = get().candidates(me).filter((m) => !sent.has(m.id));
        return list.length ? list[Math.floor(Math.random() * list.length)] : null;
      },

      randomLike: (me, target) => {
        if (!get().canMatch(me)) return { status: 'NEED_PROFILE' };
        const back = get().likeRequests.find((r) => r.from === target && r.to === me && r.status === 'PENDING');
        if (back) return { status: 'MATCHED', room: get().respond(me, back.id, true)! };
        const req: LikeRequest = { id: uid('lk'), from: me, to: target, createdAt: nowIso(), status: 'PENDING', via: 'RANDOM' };
        set((s) => ({ likeRequests: [req, ...s.likeRequests] }));
        // 예시 상대(로그인 계정이 아닌 회원)는 몇 초 뒤 OK — 실제로는 상대가 앱의 받은 좋아요에서 누른다
        const t = get().members.find((m) => m.id === target);
        if (t && !t.loginId) setTimeout(() => get().respond(target, req.id, true), 6000);
        return { status: 'SENT' };
      },

      send: (me, roomId, m) => {
        const msg: Message = { id: uid('m'), roomId, senderId: me, sentAt: nowIso(), read: false, ...m };
        set((s) => ({
          messages: [...s.messages, msg],
          matches: s.matches.map((x) => (x.id === roomId ? { ...x, messageCount: x.messageCount + 1, lastMessageAt: msg.sentAt } : x)),
        }));
        // 예시 상대(user1 · user2 가 아닌 회원)는 잠시 뒤 읽고 답장한다
        const room = get().matches.find((x) => x.id === roomId);
        const other = room?.memberIds.find((x) => x !== me);
        if (room && other && !get().members.find((x) => x.id === other)?.loginId && room.status === 'ACTIVE') {
          setTimeout(() => get().markRead(other, roomId), 900);
          setTimeout(() => {
            const n = get().messages.filter((x) => x.roomId === roomId && x.senderId === other).length;
            get().send(other, roomId, { kind: 'TEXT', text: AUTO_REPLIES[n % AUTO_REPLIES.length] });
          }, 2200);
        }
      },

      markRead: (me, roomId) => {
        const has = get().messages.some((m) => m.roomId === roomId && m.senderId !== me && !m.read);
        if (!has) return;
        set((s) => ({ messages: s.messages.map((m) => (m.roomId === roomId && m.senderId !== me && !m.read ? { ...m, read: true } : m)) }));
      },

      leave: (me, roomId) =>
        set((s) => ({
          matches: s.matches.map((x) => (x.id === roomId ? { ...x, status: 'LEFT', leftBy: me } : x)),
          messages: [...s.messages, { id: uid('m'), roomId, senderId: 'system', kind: 'SYSTEM', text: '상대가 대화방을 나갔어요.', sentAt: nowIso(), read: true }],
        })),

      block: (me, target) => set((s) => ({ blocks: { ...s.blocks, [me]: [...new Set([...(s.blocks[me] ?? []), target])] } })),
      unblock: (me, target) => set((s) => ({ blocks: { ...s.blocks, [me]: (s.blocks[me] ?? []).filter((x) => x !== target) } })),

      report: (me, target, reason, detail, roomId, attach = true) => {
        const evidence = roomId && attach ? get().messages.filter((m) => m.roomId === roomId && m.kind !== 'SYSTEM').slice(-REPORT_EVIDENCE_MAX) : [];
        const r: Report = { id: uid('app'), reporterId: me, targetId: target, roomId, reason, detail, evidence, createdAt: nowIso(), status: 'PENDING' };
        set((s) => ({ reports: [r, ...s.reports] }));
        get().block(me, target);
      },

      patchProfile: (me, patch) => {
        set((s) => ({ profilePatch: { ...s.profilePatch, [me]: { ...s.profilePatch[me], ...patch } } }));
        // 처음으로 필수(사진 3장 · 자기소개)를 채우면 48시간 첫인상 평가를 시작한다
        const m = get().members.find((x) => x.id === me);
        if (m && m.score === undefined && !m.reviewUntil && profileCheck(get().memberOf(me)).ready) {
          set((s) => ({ members: s.members.map((x) => (x.id === me ? { ...x, reviewUntil: new Date(Date.now() + REVIEW_HOURS * 3600_000).toISOString() } : x)) }));
        }
      },

      setNotify: (me, key, v) =>
        set((s) => ({ notify: { ...s.notify, [me]: { ...(s.notify[me] ?? { message: true, match: true, preview: true }), [key]: v } } })),

      ask: (me, category, title, body) => {
        const q: Inquiry = { id: uid('q'), memberId: me, category, title, body, at: nowIso(), status: 'WAIT' };
        set((s) => ({ inquiries: [q, ...s.inquiries] }));
        // 답변은 관리자 「1:1 문의」 화면에서 — shared/support 의 답변 저장소를 앱이 합쳐 읽는다
      },
      seeNotifications: (me) => set((s) => ({ notiSeenAt: { ...s.notiSeenAt, [me]: nowIso() } })),
      readNotice: (me, id) => set((s) => ((s.noticeRead[me] ?? []).includes(id) ? {} : { noticeRead: { ...s.noticeRead, [me]: [...(s.noticeRead[me] ?? []), id] } })),

      reset: () => set(initial()),
    });
    },
    {
      name: APP_CONFIG.storageKey,
      storage: appStorage,
      version: 6,
      // v3 : 외모 평가 · 점수 매칭 (v2 : 프로필 상세 · 좋아요 요청 · 구독 · 금지어 기록) — 예전 저장분은 버리고 새 예시 데이터로
      migrate: () => initial() as unknown as DataState,
      // 회원 · 매칭 기본값은 shared/mocks 에서 오므로, 바뀐 것만 저장해도 되지만 프로토타입이라 통째로 저장한다
    },
  ),
);

// 다른 화면(같은 브라우저의 다른 iframe)이 저장하면 다시 읽는다 → 메시지 · 읽음이 바로 보인다
onExternalChange(APP_CONFIG.storageKey, () => {
  void useData.persist.rehydrate();
});

/** 프로필 수정분을 반영한 회원 */
export function useMember(id: string | null | undefined): Member | undefined {
  // 선택한 값을 그대로 꺼내고(같은 참조) 합치기는 useMemo 로 — 매번 새 객체를 고르면 무한 렌더가 난다
  const m = useData((s) => s.members.find((x) => x.id === id));
  const p = useData((s) => (id ? s.profilePatch[id] : undefined));
  return useMemo(() => (m && p ? { ...m, ...p } : m), [m, p]);
}
