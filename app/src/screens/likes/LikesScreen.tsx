/** 좋아요 — 받은 좋아요(OK 하면 대화방 · 거절) · 보낸 좋아요(상대 OK 기다리는 중) */
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { INTEREST_MAP, LOOKING_FOR, commonInterests, distanceLabel } from '@shared/constants';
import { useData, useMember } from '@/stores/useDataStore';
import { useSession } from '@/stores/useSessionStore';
import { Screen } from '@/components/common/Screen';
import { Avatar } from '@/components/ui/GradientPhoto';
import { Button } from '@/components/ui/Button';
import { Sheet } from '@/components/ui/Sheet';
import { useToast } from '@/components/ui/Toast';
import { listTime } from '@/lib/time';
import { color, radius } from '@/theme';
import type { RootParams } from '@/navigation/types';
import { Icon } from '@/components/ui/Icon';

export default function LikesScreen({ navigation }: NativeStackScreenProps<RootParams, 'Likes'>) {
  const me = useSession((s) => s.memberId)!;
  const self = useMember(me);
  const data = useData();
  const toast = useToast((s) => s.show);
  const [tab, setTab] = useState<'in' | 'out'>('in');
  const [cancel, setCancel] = useState<{ id: string; name: string } | null>(null);
  const incoming = useMemo(() => data.incoming(me), [data, me]);
  const outgoing = useMemo(() => data.outgoing(me), [data, me]);
  const member = (id: string) => data.members.find((m) => m.id === id);
  const list = tab === 'in' ? incoming : outgoing;

  return (
    <Screen title="좋아요" onBack={() => navigation.goBack()}>
      <View style={styles.seg}>
        {([['in', `받은 좋아요 ${incoming.length}`], ['out', `보낸 좋아요 ${outgoing.length}`]] as const).map(([k, label]) => (
          <Pressable key={k} onPress={() => setTab(k)} style={[styles.segItem, tab === k && styles.segOn]} accessibilityRole="tab" accessibilityState={{ selected: tab === k }}>
            <Text style={[styles.segText, tab === k && styles.segTextOn]}>{label}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={styles.help}>{tab === 'in' ? 'OK 하면 바로 대화가 열려요. 거절해도 상대에게 알리지 않아요.' : '상대가 OK 하면 대화방이 열리고 홈 · 채팅에 보여요.'}</Text>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        {list.length === 0 && <View style={styles.empty}><Icon name={tab === 'in' ? 'mail' : 'hourglass'} size={40} color={color.textMuted} strokeWidth={1.5} /><Text style={styles.sub}>{tab === 'in' ? '아직 받은 좋아요가 없어요' : '기다리는 좋아요가 없어요'}</Text></View>}
        {list.map((r) => {
          const m = member(tab === 'in' ? r.from : r.to);
          if (!m) return null;
          const common = commonInterests(m.interests, self?.interests ?? []);
          return (
            <View key={r.id} style={styles.card}>
              <Pressable onPress={() => navigation.navigate('Profile', { memberId: m.id })} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }} accessibilityRole="button" accessibilityLabel={`${m.nickname} 프로필 보기`}>
                <Avatar photo={m.photos[0]} size={60} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.name}>{m.nickname} <Text style={styles.age}>{m.age}</Text>{r.via === 'RANDOM' && <Text style={styles.look}>  랜덤</Text>}</Text>
                  <Text style={styles.sub}>{distanceLabel(m.distanceKm)} · {m.job}{m.mbti ? ` · ${m.mbti}` : ''}</Text>
                  {m.lookingFor && <Text style={styles.look}>{LOOKING_FOR[m.lookingFor].label}</Text>}
                </View>
                <Text style={styles.time}>{listTime(r.createdAt)}</Text>
              </Pressable>
              {common.length > 0 && <Text style={styles.common}>겹치는 관심사 {common.map((i) => INTEREST_MAP[i]?.label).join(' · ')}</Text>}
              {tab === 'in' ? (
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <Button title="거절" kind="outline" small style={{ flex: 1 }} onPress={() => { data.respond(me, r.id, false); toast('거절했어요.'); }} />
                  <Button title="OK · 대화 시작" small style={{ flex: 2 }} onPress={() => {
                    if (!data.canMatch(me)) { toast('자기소개를 먼저 써야 OK 할 수 있어요.'); return navigation.navigate('EditProfile'); }
                    const room = data.respond(me, r.id, true);
                    if (room) navigation.navigate('ChatRoom', { roomId: room.id });
                  }} />
                </View>
              ) : (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text style={[styles.wait, { flex: 1 }]}>{m.nickname} 님의 OK 를 기다리는 중</Text>
                  <Button title="좋아요 취소" kind="outline" small onPress={() => setCancel({ id: r.id, name: m.nickname })} />
                </View>
              )}
            </View>
          );
        })}
      </ScrollView>

      {/* 보낸 좋아요 취소 — 쓴 하트는 돌려주지 않는다 */}
      <Sheet visible={!!cancel} onClose={() => setCancel(null)} title="좋아요를 취소할까요?">
        <Text style={{ color: color.textSub, lineHeight: 20, marginBottom: 16 }}>{cancel?.name} 님에게 보낸 좋아요가 사라지고, 상대의 받은 좋아요 · 알림에서도 없어져요.{'\n'}<Text style={{ fontWeight: '700', color: color.text }}>쓴 하트는 돌려받지 못해요.</Text></Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Button title="그대로 두기" kind="outline" style={{ flex: 1 }} onPress={() => setCancel(null)} />
          <Button title="취소하기" kind="danger" style={{ flex: 1 }} onPress={() => { if (cancel && data.cancelLike(me, cancel.id)) toast('좋아요를 취소했어요.'); setCancel(null); }} />
        </View>
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  seg: { flexDirection: 'row', margin: 16, marginBottom: 6, padding: 3, borderRadius: radius.pill, backgroundColor: color.surface2, borderWidth: 1, borderColor: color.line },
  segItem: { flex: 1, height: 36, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: color.surface },
  segText: { fontSize: 14, fontWeight: '600', color: color.textSub },
  segTextOn: { color: color.primary, fontWeight: '800' },
  help: { fontSize: 12, color: color.textMuted, paddingHorizontal: 20 },
  card: { backgroundColor: color.surface, borderRadius: radius.l, borderWidth: 1, borderColor: color.line, padding: 14, gap: 12 },
  name: { fontSize: 17, fontWeight: '800', color: color.text },
  age: { fontSize: 15, fontWeight: '500', color: color.textSub },
  sub: { fontSize: 13, color: color.textSub },
  look: { fontSize: 12, color: color.primary, fontWeight: '700' },
  time: { fontSize: 11, color: color.textMuted, alignSelf: 'flex-start' },
  common: { fontSize: 13, color: color.text, backgroundColor: color.primarySoft, borderRadius: radius.m, padding: 10 },
  wait: { fontSize: 13, color: color.textSub, textAlign: 'center' },
  empty: { alignItems: 'center', paddingTop: 80, gap: 8 },
});
