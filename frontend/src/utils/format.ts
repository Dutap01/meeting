/** 날짜 · 숫자 표시 */
import { MOCK_NOW } from '@shared/mocks';

const pad = (n: number) => String(n).padStart(2, '0');

export function fmtDate(iso?: string): string {
  if (!iso) return '-';
  const d = new Date(iso);
  return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}`;
}

export function fmtDateTime(iso?: string): string {
  if (!iso) return '-';
  const d = new Date(iso);
  return `${fmtDate(iso)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** 예시 데이터의 「지금」 기준 상대 시간 */
export function fromNow(iso?: string): string {
  if (!iso) return '-';
  const base = Math.max(Date.now(), new Date(MOCK_NOW).getTime());
  const diff = Math.round((base - new Date(iso).getTime()) / 60000);
  if (diff < 1) return '방금';
  if (diff < 60) return `${diff}분 전`;
  if (diff < 60 * 24) return `${Math.floor(diff / 60)}시간 전`;
  return `${Math.floor(diff / 60 / 24)}일 전`;
}

export const num = (n: number) => n.toLocaleString('ko-KR');
