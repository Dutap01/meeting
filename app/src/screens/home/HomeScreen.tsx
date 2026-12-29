/**
 * 홈 — 로그인하면 처음 보는 대시보드. 바로 카드를 넘기지 않고 오늘 필요한 것만 모아 보여 준다.
 * 인사 · 오늘 남은 좋아요/랜덤 · 탐색 바로가기 · 받은 좋아요(OK 하면 대화) · 새 매칭 · 프로필 완성도(다 채우면 숨김) · 충전 · 안전 안내
 */
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { DEFAULT_MATCH_SETTINGS, INTRO_MIN, LOOKING_FOR, profileCheck, won } from '@shared/constants';
import { usePricing } from '@/lib/pricing';
import { useData, useMember } from '@/stores/useDataStore';
import { useSession } from '@/stores/useSessionStore';
import { Screen } from '@/components/common/Screen';
import { ProfileBanner, ProfileNudge, ReviewCard } from '@/components/common/ProfileGate';
import { Avatar } from '@/components/ui/GradientPhoto';
import { useNotifications } from '@/lib/notifications';
import { EventCarousel } from '@/components/home/EventCarousel';
import { color, grad, radius, shadow } from '@/theme';
import type { RootParams, TabParams } from '@/navigation/types';
import { Icon } from '@/components/ui/Icon';

type Props = CompositeScreenProps<BottomTabScreenProps<TabParams, 'Home'>, NativeStackScreenProps<RootParams>>;

function greeting(): string {
  const h = new Date().getHours();
  return h < 6 ? '늦은 밤이에요' : h < 12 ? '좋은 아침이에요' : h < 18 ? '좋은 오후예요' : '좋은 저녁이에요';
}

export default function HomeScreen({ navigation }: Props) {
  const me = useSession((s) => s.memberId)!;
  const self = useMember(me);
  const data = useData();
  const pricing = usePricing(); // 관리자 요금 설정 — 바뀌면 남은 사용량도 다시 계산

  const v = useMemo(() => {
    const blocked = new Set(data.blocks[me] ?? []);
    const rooms = data.roomsOf(me)
      .filter((r) => r.status === 'ACTIVE')
      .map((room) => {
        const otherId = room.memberIds.find((x) => x !== me)!;
        const other = data.members.find((m) => m.id === otherId);
        const msgs = data.messages.filter((m) => m.roomId === room.id);
        const talk = msgs.filter((m) => m.senderId !== 'system');
        return { room, other, last: msgs[msgs.length - 1], unread: talk.filter((m) => m.senderId === otherId && !m.read).length, started: talk.length > 0 };
      })
      .filter((r) => r.other && !blocked.has(r.other.id));
    const cands = data.candidates(me);
    const incoming = data.incoming(me).map((r) => ({ r, m: data.members.find((x) => x.id === r.from) })).filter((x) => x.m);
    return {
      toRate: data.toRate(me).length,
      incoming,
      outgoing: data.outgoing(me).length,
      fresh: rooms.filter((r) => !r.started),
      unread: rooms.filter((r) => r.unread > 0),
      unreadTotal: rooms.reduce((n, r) => n + r.unread, 0),
      near: cands.filter((m) => m.distanceKm <= DEFAULT_MATCH_SETTINGS.maxDistanceKm).length,
      online: cands.length,
      quota: data.quota(me),
    };
  }, [data, me, pricing]); // eslint-disable-line react-hooks/exhaustive-deps

  const noti = useNotifications(me);
  const st = profileCheck(self);
  const checks = ['자기소개', '사진 3장', '관심사 3개', '질문 답변', '원하는 만남'].map((label) => ({ label: label === '자기소개' ? `자기소개 ${INTRO_MIN}자 이상 (필수)` : label, ok: !st.missing.includes(label) }));
  const pct = st.percent;
  const writeProfile = () => navigation.navigate('EditProfile');
  const cheapest = pricing.packs.filter((p) => p.kind === 'hearts' && p.active).sort((a, b) => a.price - b.price)[0];
  const goExplore = (mode: 'nearby' | 'random') => navigation.navigate('Main', { screen: 'Explore', params: { mode } });
  const openRoom = (roomId: string) => navigation.navigate('ChatRoom', { roomId });

  return (
    <Screen>
      <ProfileNudge onWrite={writeProfile} />
      {/* 맨 위 고정 — 이름 · 알림 · 내 정보 (스크롤해도 그대로) */}
      <View style={styles.hello}>
        <View style={{ flex: 1 }}>
          <Text style={styles.helloSub}>{greeting()}</Text>
          <Text style={styles.helloName}>{self?.nickname} 님</Text>
        </View>
        <Pressable onPress={() => navigation.navigate('Notifications')} style={styles.bell} accessibilityRole="button" accessibilityLabel={noti.unseen ? `알림 ${noti.unseen}개` : '알림'}>
          <Icon name="bell" size={22} color={color.text} />
          {noti.unseen > 0 && <Text style={styles.bellBadge}>{noti.unseen > 9 ? '9+' : noti.unseen}</Text>}
        </Pressable>
        <Pressable onPress={() => navigation.navigate('Main', { screen: 'My' })} accessibilityRole="button" accessibilityLabel="내 정보">
          <Avatar photo={self?.photos[0]} size={48} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.wrap}>
        {/* 이벤트 배너 (관리자 이벤트 관리) */}
        <EventCarousel onOpen={(e) => {
          if (e.link === 'NONE') return;
          if (e.link === 'Explore') return goExplore('nearby');
          (navigation.navigate as (r: string) => void)(e.link);
        }} />
        {/* 자기소개 안 쓰면 경고 — 매칭 잠김 */}
        <ProfileBanner onWrite={writeProfile} />
        {/* 가입 후 1~2일 첫인상 평가 중 */}
        <ReviewCard />
        {/* 새로 가입한 이성 평가하기 — 평가 기간인 사람이 있을 때만 */}
        {v.toRate > 0 && (
          <Pressable onPress={() => navigation.navigate('Rate')} style={[styles.card, { flexDirection: 'row', alignItems: 'center', gap: 12 }]} accessibilityRole="button" accessibilityLabel="새 회원 평가하기">
            <Icon name="star" size={26} color={color.warning} />
            <View style={{ flex: 1 }}>
              <Text style={styles.cardT}>새로 가입한 이성 {v.toRate}명 평가하기</Text>
              <Text style={styles.rowLast}>사진을 보고 1~5점 · 준 점수는 상대에게 보이지 않아요</Text>
            </View>
            <Text style={{ color: color.primary, fontWeight: '800' }}>›</Text>
          </Pressable>
        )}

        {/* 오늘 */}
        <View style={styles.today}>
          {[
            { k: '남은 하트', v: `${v.quota.likesLeft}`, u: v.quota.hearts ? `무료 ${v.quota.freeLikes}+${v.quota.hearts}` : `/ ${pricing.free.likes}` },
            { k: '랜덤 연결', v: `${v.quota.randomLeft}`, u: v.quota.tickets ? `무료 ${v.quota.freeRandom}+${v.quota.tickets}` : `/ ${pricing.free.random}` },
            { k: '안 읽은 메시지', v: `${v.unreadTotal}`, u: '개', hot: v.unreadTotal > 0 },
          ].map((s) => (
            <View key={s.k} style={styles.stat}>
              <Text style={styles.statK} numberOfLines={1}>{s.k}</Text>
              <Text style={[styles.statV, s.hot && { color: color.primary }]}>{s.v}<Text style={styles.statU}> {s.u}</Text></Text>
            </View>
          ))}
        </View>

        {/* 탐색 바로가기 */}
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Pressable style={{ flex: 1 }} onPress={() => goExplore('nearby')} accessibilityRole="button" accessibilityLabel="근처 탐색">
            <LinearGradient colors={grad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.quick}>
              <View style={styles.quickEmoji}><Icon name="pin" size={26} color="#fff" /></View>
              <Text style={[styles.quickT, { color: '#fff' }]} numberOfLines={1}>근처 탐색</Text>
              <Text style={[styles.quickS, { color: 'rgba(255,255,255,.9)' }]}>{DEFAULT_MATCH_SETTINGS.maxDistanceKm}km 안에 {v.near}명</Text>
            </LinearGradient>
          </Pressable>
          <Pressable style={[styles.quick, styles.quickLine, { flex: 1 }]} onPress={() => goExplore('random')} accessibilityRole="button" accessibilityLabel="랜덤 연결">
            <View style={styles.quickEmoji}><Icon name="dice" size={26} color={color.primary} /></View>
            <Text style={styles.quickT} numberOfLines={1}>랜덤 연결</Text>
            <Text style={styles.quickS}>비슷한 점수 {v.online}명</Text>
          </Pressable>
        </View>

        {/* 받은 좋아요 — OK 해야 대화가 열린다 */}
        <Section title="받은 좋아요" right={`전체 ${v.incoming.length} ›`} onRight={() => navigation.navigate('Likes')}>
          {v.incoming.length ? v.incoming.slice(0, 2).map(({ r, m }) => (
            <Pressable key={r.id} style={styles.row} onPress={() => navigation.navigate('Profile', { memberId: m!.id })} accessibilityRole="button" accessibilityLabel={`${m!.nickname} 소개 보기`}>
              <Avatar photo={m!.photos[0]} size={44} />
              <View style={{ flex: 1 }}>
                <Text style={styles.rowName}>{m!.nickname} <Text style={styles.rowLast}>{m!.age} · {m!.job}</Text></Text>
                <Text style={styles.rowLast} numberOfLines={1}>{m!.lookingFor ? `${LOOKING_FOR[m!.lookingFor].label} · ` : ''}눌러서 소개 보기</Text>
              </View>
              <Pressable onPress={() => data.respond(me, r.id, false)} style={styles.no} accessibilityRole="button" accessibilityLabel={`${m!.nickname} 거절`}><Icon name="x" size={18} color={color.textSub} strokeWidth={2.2} /></Pressable>
              <Pressable onPress={() => { if (!st.ready) return writeProfile(); const room = data.respond(me, r.id, true); if (room) openRoom(room.id); }} style={styles.ok} accessibilityRole="button" accessibilityLabel={`${m!.nickname} OK`}><Text style={{ color: '#fff', fontWeight: '800' }}>OK</Text></Pressable>
            </Pressable>
          )) : <Text style={styles.empty}>아직 받은 좋아요가 없어요.{v.outgoing ? ` 보낸 좋아요 ${v.outgoing}개가 OK 를 기다리는 중이에요.` : ''}</Text>}
        </Section>

        {/* 새 매칭 */}
        <Section title="새 매칭" right={v.fresh.length ? `${v.fresh.length}명` : undefined}>
          {v.fresh.length ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 14 }}>
              {v.fresh.map(({ room, other }) => (
                <Pressable key={room.id} onPress={() => openRoom(room.id)} style={{ alignItems: 'center', gap: 6, width: 64 }} accessibilityRole="button" accessibilityLabel={`${other!.nickname}와 대화 시작`}>
                  <View style={styles.ring}><Avatar photo={other!.photos[0]} size={56} /></View>
                  <Text style={styles.freshName} numberOfLines={1}>{other!.nickname}</Text>
                </Pressable>
              ))}
            </ScrollView>
          ) : <Text style={styles.empty}>아직 새 매칭이 없어요. 탐색에서 좋아요를 눌러 보세요.</Text>}
        </Section>

        {/* 프로필 완성도 — 다 채웠으면(100%) 숨김 */}
        {pct < 100 && (
        <Section title="프로필 완성도" right={`${pct}%`}>
          <View style={styles.bar}><LinearGradient colors={grad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ width: `${pct}%`, height: '100%', borderRadius: 4 }} /></View>
          <View style={{ gap: 6, marginTop: 12 }}>
            {checks.map((c) => <View key={c.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Icon name={c.ok ? 'check' : 'x'} size={16} color={c.ok ? color.success : color.textMuted} strokeWidth={2.2} /><Text style={[styles.check, c.ok && { color: color.success }]}>{c.label}</Text></View>)}
          </View>
          {pct < 100 && (
            <Pressable onPress={() => navigation.navigate('EditProfile')} style={styles.edit} accessibilityRole="button"><Text style={{ color: color.primary, fontWeight: '700' }}>프로필 채우기 ›</Text></Pressable>
          )}
        </Section>
        )}

        {/* 충전 */}
        <Pressable onPress={() => navigation.navigate('Shop')} style={[styles.card, { flexDirection: 'row', alignItems: 'center', gap: 12 }]} accessibilityRole="button" accessibilityLabel="충전">
          <Icon name="heart" size={26} color={color.primary} fill={color.primary} />
          <View style={{ flex: 1 }}>
            <Text style={styles.cardT}>하트 · 랜덤 연결 충전</Text>
            <Text style={styles.rowLast}>매일 무료 하트 {pricing.free.likes} · 랜덤 {pricing.free.random} · {cheapest ? `하트 ${cheapest.amount}개 ${won(cheapest.price)}부터` : ''}</Text>
          </View>
          <Text style={{ color: color.primary, fontWeight: '800' }}>›</Text>
        </Pressable>

        {/* 안전 안내 */}
        <View style={styles.safe}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Icon name="shield" size={18} color={color.text} /><Text style={styles.safeT}>안전하게 만나요</Text></View>
          <Text style={styles.safeS}>연락처 · 계좌를 먼저 묻는 사람은 조심하세요. 불편하면 대화방 ⋯ 메뉴에서 바로 신고 · 차단할 수 있어요.</Text>
        </View>
      </ScrollView>
    </Screen>
  );
}

function Section({ title, right, onRight, children }: { title: string; right?: string; onRight?: () => void; children: React.ReactNode }) {
  return (
    <View style={styles.card}>
      <View style={styles.cardHead}>
        <Text style={styles.cardT}>{title}</Text>
        {right && (onRight
          ? <Pressable onPress={onRight} hitSlop={8} accessibilityRole="button"><Text style={styles.cardR}>{right}</Text></Pressable>
          : <Text style={styles.cardR}>{right}</Text>)}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 20, paddingTop: 14, gap: 14, paddingBottom: 32 },
  hello: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingTop: 10, paddingBottom: 12, backgroundColor: color.bg, borderBottomWidth: 1, borderBottomColor: color.line },
  bell: { width: 46, height: 46, borderRadius: 23, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line, alignItems: 'center', justifyContent: 'center' },
  bellBadge: { position: 'absolute', top: -3, right: -3, minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 5, backgroundColor: color.primary, color: '#fff', fontSize: 11, fontWeight: '800', textAlign: 'center', lineHeight: 20, overflow: 'hidden', borderWidth: 2, borderColor: color.bg },
  helloSub: { fontSize: 14, color: color.textSub },
  helloName: { fontSize: 24, fontWeight: '800', color: color.text, marginTop: 2 },
  today: { flexDirection: 'row', backgroundColor: color.surface, borderRadius: radius.l, borderWidth: 1, borderColor: color.line, paddingVertical: 14 },
  stat: { flex: 1, alignItems: 'center', gap: 4 },
  statK: { fontSize: 12, color: color.textSub },
  statV: { fontSize: 22, fontWeight: '800', color: color.text },
  statU: { fontSize: 12, fontWeight: '500', color: color.textMuted },
  quick: { minHeight: 124, borderRadius: radius.l, padding: 16, justifyContent: 'space-between', ...shadow },
  quickLine: { backgroundColor: color.surface, borderWidth: 1, borderColor: color.line },
  quickEmoji: { marginBottom: 12 },
  quickT: { fontSize: 18, fontWeight: '800', color: color.text },
  quickS: { fontSize: 13, color: color.textSub, marginTop: 2 },
  card: { backgroundColor: color.surface, borderRadius: radius.l, borderWidth: 1, borderColor: color.line, padding: 16 },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  cardT: { fontSize: 16, fontWeight: '800', color: color.text },
  cardR: { fontSize: 13, color: color.textSub, fontWeight: '600' },
  ring: { padding: 2, borderRadius: 999, borderWidth: 2, borderColor: color.primary },
  freshName: { fontSize: 12, color: color.text, fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  rowName: { fontSize: 15, fontWeight: '700', color: color.text },
  rowLast: { fontSize: 13, color: color.textSub, marginTop: 1 },
  time: { fontSize: 11, color: color.textMuted },
  badge: { minWidth: 20, height: 20, borderRadius: 10, backgroundColor: color.primary, color: '#fff', fontSize: 11, fontWeight: '800', textAlign: 'center', lineHeight: 20, paddingHorizontal: 5, overflow: 'hidden' },
  empty: { fontSize: 14, color: color.textMuted },
  bar: { height: 8, borderRadius: 4, backgroundColor: color.surface2, overflow: 'hidden' },
  check: { fontSize: 14, color: color.textSub },
  edit: { marginTop: 12, alignSelf: 'flex-start' },
  ok: { height: 34, paddingHorizontal: 14, borderRadius: 17, backgroundColor: color.primary, alignItems: 'center', justifyContent: 'center' },
  no: { width: 34, height: 34, borderRadius: 17, borderWidth: 1, borderColor: color.lineStrong, alignItems: 'center', justifyContent: 'center' },
  safe: { backgroundColor: color.primarySoft, borderRadius: radius.l, padding: 16, gap: 6 },
  safeT: { fontSize: 15, fontWeight: '800', color: color.text },
  safeS: { fontSize: 13, color: color.textSub, lineHeight: 19 },
});
