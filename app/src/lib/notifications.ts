/**
 * 알림 — 지금 데이터에서 「알아야 할 것」을 모아 만든다 (서버가 없어서 저장하지 않고 그때그때 계산).
 * 받은 좋아요 · OK 받음 · 새 메시지 · 상담 답변 · 새 공지 · 프로필 미완성 · 평가 · 무료 사용량.
 * 알림 화면을 열면 그 시각 이후 것만 「새 알림」(종 배지 숫자).
 */
import { useMemo } from 'react';
import { profileCheck } from '@shared/constants';
import { useData } from '@/stores/useDataStore';
import { nowIso } from '@/lib/time';
import { useMyInquiries, useMyOps, useNotices } from '@/lib/support';
import type { IconName } from '@/components/ui/Icon';

export type NotiKind = 'like' | 'accepted' | 'message' | 'answer' | 'notice' | 'profile' | 'review' | 'quota' | 'ops';

export interface Noti {
  id: string;
  kind: NotiKind;
  icon: IconName;
  title: string;
  body: string;
  at: string;
  /** 해야 할 일 (프로필 · 사용량) — 위에 고정, 읽어도 남는다 */
  todo?: boolean;
  isNew: boolean;
  /** 누르면 갈 화면 — navigation.navigate(route, params) · 빈 값이면 이동 없음 (알림에서 전부 읽음) */
  route: string;
  params?: object;
  /** 상대 회원 (아바타) */
  memberId?: string;
}

export function useNotifications(me: string | null) {
  const data = useData();
  const notices = useNotices();
  const myQs = useMyInquiries(me ?? '');
  const ops = useMyOps(me);
  return useMemo(() => {
    if (!me) return { list: [] as Noti[], unseen: 0 };
    const seen = data.notiSeenAt[me] ?? '';
    const nick = (id: string) => data.memberOf(id)?.nickname ?? '상대';
    const blocked = data.blocks[me] ?? [];
    const out: Omit<Noti, 'isNew'>[] = [];

    // 프로필 · 평가 · 사용량 (해야 할 일)
    const self = data.memberOf(me);
    const st = profileCheck(self);
    if (!st.ready) out.push({ id: 'todo-profile', kind: 'profile', todo: true, icon: 'pencil', title: '프로필을 채워야 매칭돼요', body: `남은 필수: ${st.required.join(' · ')}`, at: nowIso(), route: 'EditProfile' });
    const q = data.quota(me);
    if (st.ready && q.likesLeft === 0) out.push({ id: 'todo-quota', kind: 'quota', todo: true, icon: 'heart', title: '오늘 하트를 다 썼어요', body: '자정에 무료 하트가 다시 채워져요 · 충전하면 바로 더 보낼 수 있어요', at: nowIso(), route: 'Shop' });
    const sc = data.scoreOf(me);
    if (sc.inReview) out.push({ id: 'review-on', kind: 'review', icon: 'hourglass', title: '첫인상 평가 중이에요', body: `지금까지 ${sc.count}명이 평가했어요 · 끝나면 비슷한 점수의 이성을 소개해요`, at: self?.joinedAt ?? nowIso(), route: 'Main', params: { screen: 'My' } });
    else if (sc.score !== undefined && sc.reviewUntil) out.push({ id: 'review-done', kind: 'review', icon: 'star', title: `첫인상 점수가 나왔어요 — ${sc.score.toFixed(1)}점`, body: '나에게만 보여요 · 이제 탐색에서 만날 수 있어요', at: sc.reviewUntil, route: 'Main', params: { screen: 'My' } });

    // 받은 좋아요
    data.incoming(me).forEach((r) => out.push({ id: 'like-' + r.id, kind: 'like', icon: 'mail', title: `${nick(r.from)}님이 ${r.via === 'RANDOM' ? '랜덤으로 ' : ''}좋아요를 보냈어요`, body: 'OK 하면 바로 대화가 열려요', at: r.createdAt, route: 'Likes', memberId: r.from }));
    // 내가 보낸 좋아요를 OK
    data.likeRequests.filter((r) => r.from === me && r.status === 'ACCEPTED').forEach((r) => {
      const room = data.matches.find((m) => m.memberIds.includes(me) && m.memberIds.includes(r.to));
      out.push({ id: 'acc-' + r.id, kind: 'accepted', icon: 'sparkle', title: `${nick(r.to)}님이 좋아요를 OK 했어요`, body: '대화방이 열렸어요 · 먼저 인사해 보세요', at: r.respondedAt ?? r.createdAt, route: room ? 'ChatRoom' : 'Main', params: room ? { roomId: room.id } : { screen: 'Chats' }, memberId: r.to });
    });
    // 안 읽은 메시지 (방마다 하나)
    const preview = data.notify[me]?.preview ?? true;
    data.matches.filter((m) => m.memberIds.includes(me) && m.status === 'ACTIVE').forEach((m) => {
      const other = m.memberIds.find((x) => x !== me)!;
      if (blocked.includes(other)) return;
      const unread = data.messages.filter((x) => x.roomId === m.id && x.senderId !== me && x.senderId !== 'system' && !x.read);
      if (!unread.length) return;
      const last = unread[unread.length - 1];
      out.push({ id: 'msg-' + m.id + '-' + last.id, kind: 'message', icon: 'chat', title: `${nick(other)}님의 새 메시지 ${unread.length}개`, body: preview ? (last.text ?? (last.kind === 'IMAGE' ? '사진' : '동영상')) : '새 메시지가 왔어요', at: last.sentAt, route: 'ChatRoom', params: { roomId: m.id }, memberId: other });
    });
    // 상담 답변
    myQs.filter((x) => x.status === 'DONE').forEach((x) => out.push({ id: 'ans-' + x.id, kind: 'answer', icon: 'headset', title: '1:1 상담에 답변이 왔어요', body: x.title, at: x.answeredAt ?? x.at, route: 'Support', params: { tab: 'mine' } }));
    // 운영팀 안내 — 두 사람 모두에게 보낸 것은 대화방에도 남아 있어 그 방으로, 아니면 알림에서 전부 읽는다
    ops.forEach((o) => {
      const inRoom = o.target === 'BOTH' && !!o.roomId && data.matches.some((m) => m.id === o.roomId);
      out.push({ id: 'ops-' + o.id, kind: 'ops', icon: 'shield', title: '운영팀 안내', body: o.text, at: o.at, route: inRoom ? 'ChatRoom' : '', params: inRoom ? { roomId: o.roomId } : undefined });
    });
    // 안 읽은 공지
    const read = data.noticeRead[me] ?? [];
    notices.filter((n) => !read.includes(n.id)).slice(0, 3).forEach((n) => out.push({ id: 'nt-' + n.id, kind: 'notice', icon: 'megaphone', title: `[${n.tag}] ${n.title}`, body: n.body.split('\n')[0], at: n.at, route: 'Notice', params: { id: n.id } }));

    const list: Noti[] = out
      .map((n) => ({ ...n, isNew: !n.todo && n.at > seen }))
      .sort((a, b) => (a.todo === b.todo ? b.at.localeCompare(a.at) : a.todo ? -1 : 1));
    return { list, unseen: list.filter((n) => n.isNew || n.todo).length };
  }, [data, me, notices, myQs, ops]);
}
