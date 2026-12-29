/**
 * 랜덤 (탐색 탭 안의 한 칸) — 연결 버튼(랜덤 1회) → 무작위 이성 미리보기 → 좋아요 보내기
 * → 상대가 받은 좋아요에서 OK 해야 대화방 (근처 탐색과 같은 방식 · 둘 다 접속해 있을 필요 없음)
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { Member } from '@shared/types';
import { INTEREST_MAP, commonInterests, distanceLabel } from '@shared/constants';
import { useData, useMember } from '@/stores/useDataStore';
import { usePricing } from '@/lib/pricing';
import { useSession } from '@/stores/useSessionStore';
import { useToast } from '@/components/ui/Toast';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { GradientPhoto } from '@/components/ui/GradientPhoto';
import { HeartLoader } from '@/components/ui/HeartLoader';
import { color, grad, radius, shadow } from '@/theme';
import { LinearGradient } from 'expo-linear-gradient';
import type { RootParams } from '@/navigation/types';
import { Icon } from '@/components/ui/Icon';

type Props = { navigation: Pick<NativeStackNavigationProp<RootParams>, 'navigate'> };
type Phase = 'idle' | 'searching' | 'found' | 'sent' | 'none';

export function RandomPanel({ navigation }: Props) {
  const me = useSession((s) => s.memberId)!;
  const self = useMember(me);
  const data = useData();
  const { randomPick, randomLike, pass } = data;
  const toast = useToast((s) => s.show);
  usePricing(); // 관리자가 무료 사용량을 바꾸면 다시 그린다
  const q = data.quota(me);
  const [phase, setPhase] = useState<Phase>('idle');
  const [other, setOther] = useState<Member | null>(null);
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (phase !== 'searching') return;
    const loop = Animated.loop(Animated.timing(pulse, { toValue: 1, duration: 1400, easing: Easing.out(Easing.ease), useNativeDriver: false }));
    loop.start();
    const t = setTimeout(() => {
      const pick = randomPick(me);
      setOther(pick);
      setPhase(pick ? 'found' : 'none');
    }, 2400);
    return () => { loop.stop(); pulse.setValue(0); clearTimeout(t); };
  }, [phase, me, randomPick, pulse]);

  // 보낸 랜덤 좋아요를 상대가 OK 하면 → 대화방 열기 버튼
  const room = useMemo(() => {
    if (phase !== 'sent' || !other) return null;
    const ok = data.likeRequests.find((r) => r.from === me && r.to === other.id && r.via === 'RANDOM' && r.status === 'ACCEPTED');
    return ok ? data.matches.find((m) => m.type === 'RANDOM' && m.memberIds.includes(me) && m.memberIds.includes(other.id)) ?? null : null;
  }, [phase, other, data.likeRequests, data.matches, me]);

  const sendLike = () => {
    if (!other) return;
    const res = randomLike(me, other.id);
    if (res.status === 'NEED_PROFILE') { toast('자기소개 · 사진을 먼저 채워야 해요.'); return navigation.navigate('EditProfile'); }
    if (res.status === 'MATCHED') { toast('상대도 이미 좋아요를 보냈어요 — 대화가 열렸어요!'); return navigation.navigate('ChatRoom', { roomId: res.room.id }); }
    setPhase('sent');
  };

  const start = () => {
    // 하루 기본 횟수(무료 3회) + 추가 구매분 — 다 쓰면 구독 · 추가 구매로
    if (!data.useRandom(me)) {
      toast('랜덤 연결을 다 썼어요. 충전하면 더 할 수 있어요.');
      return navigation.navigate('Shop');
    }
    setPhase('searching');
  };
  const common = other && self ? commonInterests(other.interests, self.interests) : [];

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.head}>
        <Text style={styles.sub}>비슷한 점수의 이성을 무작위로 소개해요 · 오늘 {q.randomLeft}회 남음</Text>
      </View>

      {(phase === 'idle' || phase === 'searching' || phase === 'none') && (
        <View style={styles.center}>
          <View style={styles.orbWrap}>
            {phase === 'searching'
              ? <HeartLoader size={120} />
              : <LinearGradient colors={grad} style={styles.orb}><Icon name="dice" size={56} color="#fff" strokeWidth={1.6} /></LinearGradient>}
          </View>
          <Text style={styles.big}>{phase === 'searching' ? '연결할 사람을 찾고 있어요…' : phase === 'none' ? '지금은 소개할 사람이 없어요' : '우연한 만남, 가볍게 시작해요'}</Text>
          <Text style={styles.sub}>{phase === 'none' ? '잠시 뒤에 다시 시도해 주세요.' : '좋아요를 보내고 상대가 OK 해야 대화가 시작돼요. 이미 만난 사람 · 차단한 사람은 나오지 않아요.'}</Text>
          {phase === 'searching'
            ? <Button title="찾기 취소" kind="outline" onPress={() => setPhase('idle')} style={{ marginTop: 24, width: 220 }} />
            : <Button title={q.randomLeft > 0 ? '랜덤 연결 시작' : '충전하고 더 하기'} onPress={start} style={{ marginTop: 24, width: 220 }} />}
        </View>
      )}

      {(phase === 'found' || phase === 'sent') && other && (
        <View style={styles.found}>
          <View style={styles.preview}>
            <GradientPhoto photo={other.photos[0]} fontSize={90} style={{ height: 300 }} />
            <View style={{ padding: 18, gap: 8 }}>
              <Text style={styles.name}>{other.nickname} <Text style={{ fontSize: 18, fontWeight: '500' }}>{other.age}</Text></Text>
              <Text style={styles.sub2}>{distanceLabel(other.distanceKm)} · {other.job}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {other.interests.map((i) => <Chip key={i} small label={INTEREST_MAP[i]?.label ?? i} on={common.includes(i)} />)}
              </View>
            </View>
          </View>
          {phase === 'found' ? (
            <>
              <Text style={styles.timer}>마음에 들면 좋아요를 보내 보세요 — 상대가 OK 하면 대화가 열려요</Text>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Button title="다음에" kind="outline" style={{ flex: 1 }} onPress={() => { pass(me, other.id); setPhase('idle'); setOther(null); }} />
                <Button title="좋아요 보내기" style={{ flex: 2 }} onPress={sendLike} />
              </View>
            </>
          ) : room ? (
            <>
              <Text style={styles.timer}>{other.nickname}님이 OK 했어요!</Text>
              <Button title="대화 시작하기" onPress={() => { setPhase('idle'); setOther(null); navigation.navigate('ChatRoom', { roomId: room.id }); }} />
            </>
          ) : (
            <>
              <Text style={styles.timer}>좋아요를 보냈어요 · {other.nickname}님의 OK를 기다리는 중…</Text>
              <Text style={styles.sub}>상대가 받은 좋아요에서 OK 하면 알림 · 채팅에 떠요. 기다리지 않고 나가도 돼요.</Text>
              <Button title="다른 사람 찾기" kind="outline" onPress={() => { setPhase('idle'); setOther(null); }} />
            </>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  head: { paddingHorizontal: 20, paddingTop: 2, paddingBottom: 4 },
  sub: { fontSize: 13, color: color.textSub, textAlign: 'center', paddingHorizontal: 24, lineHeight: 19 },
  sub2: { fontSize: 14, color: color.textSub },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, paddingBottom: 40 },
  orbWrap: { width: 200, height: 200, alignItems: 'center', justifyContent: 'center', marginBottom: 18 },
  ring: { position: 'absolute', width: 150, height: 150, borderRadius: 75, backgroundColor: color.primary },
  orb: { width: 150, height: 150, borderRadius: 75, alignItems: 'center', justifyContent: 'center', ...shadow },
  big: { fontSize: 19, fontWeight: '800', color: color.text },
  found: { flex: 1, padding: 16, gap: 14 },
  preview: { backgroundColor: color.surface, borderRadius: radius.l, overflow: 'hidden', ...shadow },
  name: { fontSize: 24, fontWeight: '800', color: color.text },
  timer: { textAlign: 'center', color: color.primary, fontWeight: '700' },
});
