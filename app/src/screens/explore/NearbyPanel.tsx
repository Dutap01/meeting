/** 근처 — 가까운 순 후보 카드. 하트 = 좋아요 요청, 상대가 OK 해야 대화방 (탐색 탭 안의 한 칸) */
import { useMemo, useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { Match, Member } from '@shared/types';
import { DEFAULT_MATCH_SETTINGS } from '@shared/constants';
import { useData, useMember } from '@/stores/useDataStore';
import { usePricing } from '@/lib/pricing';
import { useSession } from '@/stores/useSessionStore';
import { SwipeCard } from '@/components/match/SwipeCard';
import { Button } from '@/components/ui/Button';
import { GradientPhoto } from '@/components/ui/GradientPhoto';
import { useToast } from '@/components/ui/Toast';
import { color } from '@/theme';
import type { RootParams } from '@/navigation/types';
import { Icon } from '@/components/ui/Icon';

type Props = { navigation: Pick<NativeStackNavigationProp<RootParams>, 'navigate'>; onRandom: () => void };


export function NearbyPanel({ navigation, onRandom }: Props) {
  const me = useSession((s) => s.memberId)!;
  const self = useMember(me);
  const data = useData();
  const list = useMemo(() => data.candidates(me), [data, me]);
  const [matched, setMatched] = useState<{ room: Match; other: Member } | null>(null);
  const toast = useToast((s) => s.show);
  usePricing(); // 관리자가 무료 사용량을 바꾸면 다시 그린다
  const q = data.quota(me);
  const top = list[0];
  const near = list.filter((m) => m.distanceKm <= DEFAULT_MATCH_SETTINGS.maxDistanceKm).length;

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.head}>
        <Text style={styles.sub}>{`하트 ${q.likesLeft} 남음 · `}{near > 0 ? `${DEFAULT_MATCH_SETTINGS.maxDistanceKm}km 안에 ${near}명` : `거리를 넓혀 찾았어요 · ${list.length}명`}</Text>
      </View>
      <View style={styles.body}>
        {top ? (
          <SwipeCard
            key={top.id}
            member={top}
            mine={self?.interests ?? []}
            onOpen={() => navigation.navigate('Profile', { memberId: top.id })}
            onPass={() => data.pass(me, top.id)}
            onLike={() => {
              const res = data.like(me, top.id);
              if (res.status === 'NO_QUOTA') {
                toast('하트를 다 썼어요. 충전하면 더 보낼 수 있어요.');
                return navigation.navigate('Shop');
              }
              if (res.status === 'NEED_PROFILE') { toast('자기소개를 먼저 써 주세요.'); return navigation.navigate('EditProfile'); }
              if (res.status === 'MATCHED') setMatched({ room: res.room, other: top });
              else toast(`좋아요를 보냈어요. ${top.nickname} 님이 OK 하면 대화가 열려요.`);
            }}
          />
        ) : (
          <View style={styles.empty}>
            <Icon name="moon" size={44} color={color.textMuted} strokeWidth={1.5} />
            <Text style={styles.emptyT}>근처 사람을 모두 봤어요</Text>
            <Text style={styles.sub}>새로운 사람이 오면 알려 드릴게요. 랜덤 연결도 해 보세요!</Text>
            <Button title="랜덤 연결하러 가기" onPress={onRandom} style={{ marginTop: 12 }} />
          </View>
        )}
      </View>

      <Modal visible={!!matched} transparent animationType="fade" onRequestClose={() => setMatched(null)}>
        <View style={styles.matchBack}>
          <Text style={styles.matchTitle}>서로 OK!</Text>
          <Text style={styles.matchSub}>{matched?.other.nickname} 님이 먼저 보낸 좋아요와 이어졌어요</Text>
          <View style={{ flexDirection: 'row', gap: -18, marginVertical: 28 }}>
            <GradientPhoto photo={self?.photos[0]} round fontSize={44} style={styles.matchPhoto} />
            <GradientPhoto photo={matched?.other.photos[0]} round fontSize={44} style={styles.matchPhoto} />
          </View>
          <Button title="대화 시작하기" style={{ alignSelf: 'stretch' }} onPress={() => { const id = matched!.room.id; setMatched(null); navigation.navigate('ChatRoom', { roomId: id }); }} />
          <Button title="계속 둘러보기" kind="ghost" style={{ alignSelf: 'stretch', marginTop: 6 }} onPress={() => setMatched(null)} />
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { paddingHorizontal: 20, paddingTop: 2, paddingBottom: 4 },
  sub: { fontSize: 13, color: color.textSub, textAlign: 'center' },
  body: { flex: 1, paddingHorizontal: 16, paddingTop: 8 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, padding: 24 },
  emptyT: { fontSize: 18, fontWeight: '800', color: color.text },
  matchBack: { flex: 1, backgroundColor: 'rgba(31,26,28,0.86)', alignItems: 'center', justifyContent: 'center', padding: 32 },
  matchTitle: { color: '#fff', fontSize: 30, fontWeight: '900' },
  matchSub: { color: 'rgba(255,255,255,0.85)', fontSize: 15, marginTop: 8 },
  matchPhoto: { width: 120, height: 120, borderWidth: 4, borderColor: '#fff' },
});
