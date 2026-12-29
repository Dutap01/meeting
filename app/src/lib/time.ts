/** 시간 표시 */
import { MOCK_NOW } from '@shared/mocks';

export const nowIso = () => new Date(Math.max(Date.now(), new Date(MOCK_NOW).getTime())).toISOString();

export function chatTime(iso: string): string {
  const d = new Date(iso);
  const h = d.getHours();
  return `${h < 12 ? '오전' : '오후'} ${h % 12 === 0 ? 12 : h % 12}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function listTime(iso?: string): string {
  if (!iso) return '';
  const diff = Math.round((new Date(nowIso()).getTime() - new Date(iso).getTime()) / 60000);
  if (diff < 1) return '방금';
  if (diff < 60) return `${diff}분 전`;
  if (diff < 60 * 24) return `${Math.floor(diff / 60)}시간 전`;
  return `${Math.floor(diff / 1440)}일 전`;
}
