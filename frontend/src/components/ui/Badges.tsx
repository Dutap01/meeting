/** 상태 배지 — 색과 글자를 함께 쓴다 */
import type { MatchStatus, MatchType, MemberStatus, ReportStatus } from '@shared/types';
import { MEMBER_STATUS, REPORT_STATUS } from '@shared/constants';
import { Icon } from '@/components/ui/Icon';

export function MemberStatusBadge({ status }: { status: MemberStatus }) {
  const cls = status === 'ACTIVE' ? 'mt-badge--success' : status === 'SUSPENDED' ? 'mt-badge--warning' : status === 'BANNED' ? 'mt-badge--danger' : '';
  const icon = status === 'SUSPENDED' ? <Icon name="pause" /> : status === 'BANNED' ? <Icon name="ban" /> : null;
  return <span className={`mt-badge ${cls}`}>{icon} {MEMBER_STATUS[status]}</span>;
}

export function ReportStatusBadge({ status }: { status: ReportStatus }) {
  const cls = status === 'PENDING' ? 'mt-badge--danger' : status === 'RESOLVED' ? 'mt-badge--success' : '';
  const icon = status === 'RESOLVED' ? <Icon name="check" /> : null;
  return <span className={`mt-badge ${cls}`}>{icon} {REPORT_STATUS[status]}</span>;
}

export function MatchTypeBadge({ type }: { type: MatchType }) {
  return type === 'NEARBY' ? <span className="mt-badge mt-badge--primary"><Icon name="pin" />근처</span> : <span className="mt-badge mt-badge--info"><Icon name="dice" />랜덤</span>;
}

export function MatchStatusBadge({ status }: { status: MatchStatus }) {
  if (status === 'ACTIVE') return <span className="mt-badge mt-badge--success"><Icon name="chat" />대화 중</span>;
  if (status === 'LEFT') return <span className="mt-badge">나감</span>;
  return <span className="mt-badge mt-badge--danger"><Icon name="ban" />운영자 종료</span>;
}
