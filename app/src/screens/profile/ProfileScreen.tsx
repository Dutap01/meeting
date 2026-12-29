/** 상대 프로필 — 사진 넘겨 보기 · 인증 · 원하는 만남 · 기본 정보 · 소개 · 질문 답변 · 관심사(공통 강조) · 신고 · 차단 */
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { INTEREST_MAP, LOOKING_FOR, commonInterests, distanceLabel } from '@shared/constants';
import { useData, useMember } from '@/stores/useDataStore';
import { useSession } from '@/stores/useSessionStore';
import { Screen } from '@/components/common/Screen';
import { Chip } from '@/components/ui/Chip';
import { GradientPhoto } from '@/components/ui/GradientPhoto';
import { useToast } from '@/components/ui/Toast';
import { color } from '@/theme';
import type { RootParams } from '@/navigation/types';

export default function ProfileScreen({ route, navigation }: NativeStackScreenProps<RootParams, 'Profile'>) {
  const me = useSession((s) => s.memberId)!;
  const self = useMember(me);
  const m = useMember(route.params.memberId);
  const block = useData((s) => s.block);
  const toast = useToast((s) => s.show);
  const [idx, setIdx] = useState(0);
  if (!m) return null;
  const common = commonInterests(m.interests, self?.interests ?? []);

  return (
    <Screen title={m.nickname} onBack={() => navigation.goBack()}>
      <ScrollView>
        <Pressable onPress={() => setIdx((i) => (i + 1) % m.photos.length)} accessibilityLabel={`사진 ${idx + 1} / ${m.photos.length}, 눌러서 다음 사진`}>
          <GradientPhoto photo={m.photos[idx]} fontSize={110} style={{ height: 420 }} />
          <View style={styles.dots}>{m.photos.map((p, i) => <View key={p.id} style={[styles.dot, i === idx && { backgroundColor: '#fff' }]} />)}</View>
        </Pressable>
        <View style={styles.body}>
          <Text style={styles.name}>{m.nickname} <Text style={{ fontSize: 20, fontWeight: '500' }}>{m.age}</Text></Text>
          <Text style={styles.meta}>{distanceLabel(m.distanceKm)} · {m.region.split(' ').slice(0, 2).join(' ')}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
            {m.verified?.phone && <Text style={styles.badge}>본인 인증</Text>}
            {m.verified?.photo && <Text style={styles.badge}>사진 인증</Text>}
            {m.lookingFor && <Text style={[styles.badge, styles.badgeLook]}>{LOOKING_FOR[m.lookingFor].label}</Text>}
          </View>

          <Text style={styles.h}>자기소개</Text>
          <Text style={styles.intro}>{m.intro}</Text>

          <Text style={styles.h}>기본 정보</Text>
          <View style={styles.grid}>
            {([['직업', m.job], ['키', m.heightCm && `${m.heightCm}cm`], ['학력', m.education], ['MBTI', m.mbti], ['음주', m.drinking], ['흡연', m.smoking], ['종교', m.religion]] as const)
              .filter(([, v]) => !!v)
              .map(([k, v]) => (
                <View key={k} style={styles.cell}><Text style={styles.cellK}>{k}</Text><Text style={styles.cellV}>{v}</Text></View>
              ))}
          </View>

          {(m.prompts ?? []).map((p) => (
            <View key={p.q} style={styles.prompt}>
              <Text style={styles.promptQ}>{p.q}</Text>
              <Text style={styles.promptA}>{p.a}</Text>
            </View>
          ))}
          <Text style={styles.h}>관심사 {common.length > 0 && <Text style={{ color: color.primary }}>· 공통 {common.length}개</Text>}</Text>
          <View style={styles.chips}>{m.interests.map((i) => <Chip key={i} label={INTEREST_MAP[i]?.label ?? i} on={common.includes(i)} />)}</View>
          <View style={styles.safety}>
            <Pressable onPress={() => navigation.navigate('Report', { targetId: m.id })} accessibilityRole="button"><Text style={styles.danger}>신고하기</Text></Pressable>
            <Pressable onPress={() => { block(me, m.id); toast('차단했어요. 서로 보이지 않아요.'); navigation.goBack(); }} accessibilityRole="button"><Text style={styles.danger}>차단하기</Text></Pressable>
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  dots: { position: 'absolute', top: 12, left: 12, right: 12, flexDirection: 'row', gap: 4 },
  dot: { flex: 1, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.45)' },
  body: { padding: 20, gap: 8 },
  name: { fontSize: 28, fontWeight: '800', color: color.text },
  meta: { fontSize: 14, color: color.textSub },
  h: { fontSize: 15, fontWeight: '700', color: color.text, marginTop: 14 },
  intro: { fontSize: 15, lineHeight: 23, color: color.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  badge: { fontSize: 12, fontWeight: '700', color: color.success, backgroundColor: color.successSoft, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999, overflow: 'hidden' },
  badgeLook: { color: color.primary, backgroundColor: color.primarySoft },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cell: { width: '48.5%', backgroundColor: color.surface, borderWidth: 1, borderColor: color.line, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 12, gap: 2 },
  cellK: { fontSize: 12, color: color.textSub },
  cellV: { fontSize: 15, fontWeight: '700', color: color.text },
  prompt: { marginTop: 12, backgroundColor: color.surface, borderRadius: 16, borderWidth: 1, borderColor: color.line, padding: 16, gap: 6 },
  promptQ: { fontSize: 13, fontWeight: '700', color: color.primary },
  promptA: { fontSize: 17, fontWeight: '700', color: color.text, lineHeight: 25 },
  safety: { flexDirection: 'row', justifyContent: 'center', gap: 28, marginTop: 28, paddingTop: 18, borderTopWidth: 1, borderTopColor: color.line },
  danger: { color: color.danger, fontWeight: '700' },
});
