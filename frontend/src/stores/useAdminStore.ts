/**
 * 관리자 데이터 — 예시(mock) 데이터를 브라우저에 저장해 조치 결과가 새로고침 뒤에도 남게 한다.
 * 앱(Expo 웹)에서 만든 신고는 api/appBridge 가 읽어 합친다.
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { writeSanctionsToStorage, type SanctionsSnapshot } from '@shared/safety';
import type { Match, MatchSettings, Member, MemberStatus, Report, Sanction, SanctionLevel } from '@shared/types';
import { AUTO_BAN_REPORTS, DEFAULT_MATCH_SETTINGS, INTERESTS, SANCTION_LEVELS, autoBanCount, type Interest } from '@shared/constants';
import { MOCK_MATCHES, MOCK_MEMBERS, MOCK_NOW, MOCK_REPORTS, MOCK_SANCTIONS } from '@shared/mocks';
import { SITE } from '@/config/site';

const now = () => new Date(Math.max(Date.now(), new Date(MOCK_NOW).getTime())).toISOString();

/** 자동 처리 표시 (처리자 · 제재자) */
export const AUTO_BY = '자동';

type BanState = Pick<AdminState, 'members' | 'reports' | 'sanctions' | 'settings'>;
/**
 * 자동 영구 정지 — 관리자가 위반으로 확인한 신고가 N건(운영 설정 · 기본 3)이 되면 영구 정지한다.
 * 신고 접수만으로는 정지하지 않는다 · 남은 미처리 신고는 그대로 둔다. 잘못된 정지는 회원 상세에서 푼다.
 * 본 개발: 서버 AdminReportService.handle → SafetyService.autoBan 에서 같은 규칙.
 */
function applyAutoBan(s: BanState, targets: string[]): Partial<BanState> {
  const threshold = s.settings.autoBanReports ?? AUTO_BAN_REPORTS;
  let { members, sanctions } = s;
  const { reports } = s;
  let changed = false;
  [...new Set(targets)].forEach((tid) => {
    const m = members.find((x) => x.id === tid);
    const n = autoBanCount(reports, tid, threshold);
    if (!m || !n || m.status === 'BANNED' || m.status === 'WITHDRAWN') return;
    changed = true;
    const at = now();
    const memo = `신고 확인 ${n}건 — 자동 영구 정지`;
    members = members.map((x) => (x.id === tid ? { ...x, status: 'BANNED' as const } : x));
    sanctions = [{ id: `s-auto-${Date.now().toString(36)}-${tid}`, memberId: tid, level: 'BAN', reason: memo, createdAt: at, by: AUTO_BY }, ...sanctions];
  });
  return changed ? { members, sanctions } : {};
}

interface AdminState {
  members: Member[];
  matches: Match[];
  reports: Report[];
  sanctions: Sanction[];
  settings: MatchSettings;
  interests: Interest[];
  setMemberStatus: (memberId: string, status: MemberStatus, reason: string, by: string) => void;
  handleReport: (reportId: string, action: SanctionLevel | 'NONE', memo: string, by: string) => void;
  closeMatch: (matchId: string) => void;
  updateSettings: (patch: Partial<MatchSettings>) => void;
  addInterest: (label: string) => void;
  removeInterest: (id: string) => void;
  mergeAppReports: (reports: Report[]) => void;
  /** 앱에서 가입한 회원 · 프로필 변경을 합친다 (관리자가 바꾼 상태 · 신고 수는 그대로) */
  mergeAppMembers: (members: Member[]) => void;
  reset: () => void;
}

const initial = () => ({
  members: MOCK_MEMBERS,
  matches: MOCK_MATCHES,
  reports: MOCK_REPORTS,
  sanctions: MOCK_SANCTIONS,
  settings: DEFAULT_MATCH_SETTINGS,
  interests: INTERESTS,
});

function statusOf(level: SanctionLevel): MemberStatus | null {
  if (level === 'BAN') return 'BANNED';
  if (level === 'SUSPEND_7' || level === 'SUSPEND_30') return 'SUSPENDED';
  return null;
}

export const useAdminStore = create<AdminState>()(
  persist(
    (set, get) => ({
      ...initial(),

      setMemberStatus: (memberId, status, reason, by) =>
        set((s) => ({
          members: s.members.map((m) => (m.id === memberId ? { ...m, status } : m)),
          sanctions:
            status === 'ACTIVE'
              ? s.sanctions
              : [
                  { id: `s-${Date.now()}`, memberId, level: status === 'BANNED' ? 'BAN' : 'SUSPEND_7', reason, createdAt: now(), by, until: status === 'SUSPENDED' ? new Date(Date.now() + 7 * 86400000).toISOString() : undefined },
                  ...s.sanctions,
                ],
        })),

      handleReport: (reportId, action, memo, by) => {
        const report = get().reports.find((r) => r.id === reportId);
        if (!report) return;
        set((s) => {
          const members = s.members.map((m) => {
            if (m.id !== report.targetId || action === 'NONE') return m;
            const st = statusOf(action);
            return st ? { ...m, status: st } : m;
          });
          const sanctions =
            action === 'NONE'
              ? s.sanctions
              : [
                  {
                    id: `s-${Date.now()}`,
                    memberId: report.targetId,
                    level: action,
                    reason: memo || SANCTION_LEVELS[action].label,
                    reportId,
                    createdAt: now(),
                    until: SANCTION_LEVELS[action].days ? new Date(Date.now() + SANCTION_LEVELS[action].days! * 86400000).toISOString() : undefined,
                    by,
                  },
                  ...s.sanctions,
                ];
          const next = {
            ...s,
            members,
            sanctions,
            reports: s.reports.map((r) =>
              r.id === reportId
                ? { ...r, status: action === 'NONE' ? ('DISMISSED' as const) : ('RESOLVED' as const), action, memo, handledBy: by, handledAt: now() }
                : r,
            ),
          };
          // 위반 확인 건이 기준에 닿으면 자동 영구 정지 (반려면 세지 않음)
          const auto = action === 'NONE' ? {} : applyAutoBan(next, [report.targetId]);
          return { members: next.members, sanctions: next.sanctions, reports: next.reports, ...auto };
        });
      },

      closeMatch: (matchId) =>
        set((s) => ({ matches: s.matches.map((m) => (m.id === matchId ? { ...m, status: 'CLOSED_BY_ADMIN' } : m)) })),

      updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),

      addInterest: (label) =>
        set((s) => ({ interests: [...s.interests, { id: `c-${Date.now()}`, label, emoji: '', group: '추가' }] })),

      removeInterest: (id) => set((s) => ({ interests: s.interests.filter((i) => i.id !== id) })),

      mergeAppReports: (incoming) =>
        set((s) => {
          const known = new Set(s.reports.map((r) => r.id));
          const add = incoming.filter((r) => !known.has(r.id));
          if (!add.length) return {};
          return { reports: [...add, ...s.reports] };
        }),

      mergeAppMembers: (incoming) =>
        set((s) => {
          const byId = new Map(s.members.map((m) => [m.id, m]));
          let changed = false;
          incoming.forEach((a) => {
            const cur = byId.get(a.id);
            if (!cur) { byId.set(a.id, a); changed = true; return; }
            // 프로필 · 평가 값만 앱 기준으로 — 상태(정지 등) · 신고 수는 관리자 값 유지
            const next = { ...cur, ...a, status: cur.status, reportCount: cur.reportCount };
            if (JSON.stringify(next) !== JSON.stringify(cur)) { byId.set(a.id, next); changed = true; }
          });
          if (!changed) return {};
          // 새로 가입한 회원이 위로 오게 가입일 최신순
          return { members: [...byId.values()].sort((x, y) => y.joinedAt.localeCompare(x.joinedAt)) };
        }),

      reset: () => set(initial()),
    }),
    { name: SITE.adminStorageKey, version: 4, migrate: () => ({}) as never },
  ),
);

export const memberOf = (members: Member[], id: string) => members.find((m) => m.id === id);

/** 회원 휴대폰 키 · 끝 4자리 — 예전에 저장된 예시 회원은 shared/mocks 값으로 채운다 */
export function phoneOf(m: Member): { key?: string; tail?: string } {
  if (m.phoneKey) return { key: m.phoneKey, tail: m.phoneTail };
  const mock = MOCK_MEMBERS.find((x) => x.id === m.id);
  return { key: mock?.phoneKey, tail: mock?.phoneTail };
}

/**
 * 앱에 정지 상태 알리기 (예시) — 회원 상태 · 제재가 바뀔 때마다 shared/safety 저장소 키에 적는다.
 * 앱은 이걸 읽어 「이용 정지」 화면을 띄우고, 영구 정지된 번호로는 다시 가입하지 못하게 한다. 본 개발: 서버.
 */
function sanctionsSnapshot(s: Pick<AdminState, 'members' | 'sanctions'>): SanctionsSnapshot {
  const latest = new Map<string, Sanction>();
  [...s.sanctions].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).forEach((x) => {
    if (x.level !== 'WARNING' && !latest.has(x.memberId)) latest.set(x.memberId, x);
  });
  const members: SanctionsSnapshot['members'] = {};
  s.members.forEach((m) => {
    const x = m.status === 'SUSPENDED' || m.status === 'BANNED' ? latest.get(m.id) : undefined;
    members[m.id] = { status: m.status, level: x?.level, until: m.status === 'SUSPENDED' ? x?.until : undefined, at: x?.createdAt };
  });
  const bannedPhones = s.members.filter((m) => m.status === 'BANNED').map((m) => phoneOf(m).key).filter((k): k is string => !!k);
  return { members, bannedPhones, savedAt: now() };
}

if (typeof window !== 'undefined') {
  writeSanctionsToStorage(sanctionsSnapshot(useAdminStore.getState()));
  useAdminStore.subscribe((st, prev) => {
    if (st.members !== prev.members || st.sanctions !== prev.sanctions) writeSanctionsToStorage(sanctionsSnapshot(st));
  });
}
