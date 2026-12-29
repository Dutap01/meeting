/**
 * 외모 평가 — 가입 후 평가 기간(48시간)인 이성 회원의 사진을 보고 1~5점을 준다.
 * 준 점수는 상대에게 보이지 않고, 평균이 그 사람의 점수가 되어 비슷한 점수끼리 먼저 매칭된다.
 */
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { Rating } from '@shared/types';
import { SCORE_LABELS } from '@shared/constants';
import { useData } from '@/stores/useDataStore';
import { useSession } from '@/stores/useSessionStore';
import { Screen } from '@/components/common/Screen';
import { GradientPhoto } from '@/components/ui/GradientPhoto';
import { Button } from '@/components/ui/Button';
import { color, radius } from '@/theme';
import type { RootParams } from '@/navigation/types';
import { Icon } from '@/components/ui/Icon';

export default function RateScreen({ navigation }: NativeStackScreenProps<RootParams, 'Rate'>) {
  const me = useSession((s) => s.memberId)!;
  const data = useData();
  // 처음 연 순간의 목록을 고정 — 점수를 주면 목록에서 빠지므로 순서가 흔들리지 않게
  const [queue] = useState(() => data.toRate(me).map((m) => m.id));
  const [i, setI] = useState(0);
  const [photo, setPhoto] = useState(0);
  const m = useMemo(() => data.members.find((x) => x.id === queue[i]), [data.members, queue, i]);

  const give = (score: Rating['score']) => {
    if (!m) return;
    data.rate(me, m.id, score);
    setPhoto(0);
    setI(i + 1);
  };

  return (
    <Screen title="외모 평가" onBack={() => navigation.goBack()} edges={['top', 'bottom']}>
      {!m ? (
        <View style={styles.done}>
          <Icon name="check" size={52} color={color.success} strokeWidth={2} />
          <Text style={styles.doneT}>지금 평가할 사람을 다 봤어요</Text>
          <Text style={styles.sub}>새로 가입한 이성이 오면 홈에서 알려 드려요.{'\n'}평가해 주셔서 고마워요!</Text>
          <Button title="홈으로" onPress={() => navigation.goBack()} style={{ alignSelf: 'stretch', marginTop: 8 }} />
        </View>
      ) : (
        <View style={{ flex: 1, padding: 16, gap: 12 }}>
          <Text style={styles.count}>{i + 1} / {queue.length} · 새로 가입한 분이에요</Text>
          <Pressable style={{ flex: 1 }} onPress={() => setPhoto((p) => (p + 1) % m.photos.length)} accessibilityRole="button" accessibilityLabel={`${m.nickname} 사진 넘기기`}>
            <GradientPhoto photo={m.photos[photo]} fontSize={110} style={styles.photo} />
            <View style={styles.dots}>{m.photos.map((p, k) => <View key={p.id} style={[styles.dot, k === photo && { backgroundColor: '#fff' }]} />)}</View>
            <View style={styles.info}>
              <Text style={styles.name}>{m.nickname} <Text style={{ fontWeight: '500', fontSize: 20 }}>{m.age}</Text></Text>
              <Text style={styles.meta}>{m.job} · 사진을 눌러 다음 사진</Text>
            </View>
          </Pressable>
          <Text style={styles.q}>첫인상은 어떤가요?</Text>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {([1, 2, 3, 4, 5] as const).map((n) => (
              <Pressable key={n} onPress={() => give(n)} style={styles.star} accessibilityRole="button" accessibilityLabel={`${n}점 ${SCORE_LABELS[n]}`}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}><Icon name="star" size={14} color={color.warning} fill={color.warning} /><Text style={styles.starN}>{n}</Text></View>
                <Text style={styles.starL}>{SCORE_LABELS[n]}</Text>
              </Pressable>
            ))}
          </View>
          <Pressable onPress={() => { setPhoto(0); setI(i + 1); }} style={{ alignSelf: 'center', padding: 6 }} accessibilityRole="button"><Text style={styles.sub}>건너뛰기</Text></Pressable>
          <Text style={styles.note}>준 점수는 상대에게 보이지 않아요 · 비슷한 점수끼리 매칭하는 데만 써요</Text>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  count: { fontSize: 13, fontWeight: '700', color: color.primary },
  photo: { flex: 1, borderRadius: radius.l },
  dots: { position: 'absolute', top: 10, left: 12, right: 12, flexDirection: 'row', gap: 4 },
  dot: { flex: 1, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,.45)' },
  info: { position: 'absolute', left: 18, bottom: 16 },
  name: { color: '#fff', fontSize: 28, fontWeight: '800', textShadowColor: 'rgba(0,0,0,.25)', textShadowRadius: 6 },
  meta: { color: 'rgba(255,255,255,.92)', fontSize: 13 },
  q: { fontSize: 17, fontWeight: '800', color: color.text, textAlign: 'center' },
  star: { flex: 1, paddingVertical: 10, borderRadius: radius.m, borderWidth: 1, borderColor: color.line, backgroundColor: color.surface, alignItems: 'center', gap: 2 },
  starN: { fontSize: 17, fontWeight: '800', color: color.primary },
  starL: { fontSize: 10, color: color.textSub },
  note: { fontSize: 11, color: color.textMuted, textAlign: 'center' },
  sub: { fontSize: 14, color: color.textSub, textAlign: 'center', lineHeight: 21 },
  done: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 10 },
  doneT: { fontSize: 20, fontWeight: '800', color: color.text },
});
