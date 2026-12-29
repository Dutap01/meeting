/** 탐색 — 근처 · 랜덤 두 가지 만남을 한 탭에서 바꿔 가며 본다 (홈의 바로가기에서 mode 로 들어올 수 있음) */
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Screen } from '@/components/common/Screen';
import { ProfileLock, ReviewLock, useProfileState, useReview } from '@/components/common/ProfileGate';
import { color, radius } from '@/theme';
import type { ExploreMode, RootParams, TabParams } from '@/navigation/types';
import { NearbyPanel } from './NearbyPanel';
import { RandomPanel } from './RandomPanel';

type Props = CompositeScreenProps<BottomTabScreenProps<TabParams, 'Explore'>, NativeStackScreenProps<RootParams>>;

const MODES: { key: ExploreMode; label: string }[] = [
  { key: 'nearby', label: '근처' },
  { key: 'random', label: '랜덤' },
];

export default function ExploreScreen({ navigation, route }: Props) {
  const [mode, setMode] = useState<ExploreMode>(route.params?.mode ?? 'nearby');
  useEffect(() => { if (route.params?.mode) setMode(route.params.mode); }, [route.params?.mode]);
  const { ready } = useProfileState();
  const review = useReview();
  // 자기소개를 안 쓰면 탐색(근처 · 랜덤) 자체를 잠근다
  if (!ready) return <Screen><View style={styles.head}><Text style={styles.title}>탐색</Text></View><ProfileLock onWrite={() => navigation.navigate('EditProfile')} /></Screen>;
  // 가입 후 외모 평가 기간에는 매칭(탐색)이 잠긴다
  if (review.inReview) return <Screen><View style={styles.head}><Text style={styles.title}>탐색</Text></View><ReviewLock onRate={() => navigation.navigate('Rate')} /></Screen>;

  return (
    <Screen>
      <View style={styles.head}>
        <Text style={styles.title}>탐색</Text>
        <View style={styles.seg} accessibilityRole="tablist">
          {MODES.map((m) => {
            const on = mode === m.key;
            return (
              <Pressable key={m.key} onPress={() => setMode(m.key)} style={[styles.segItem, on && styles.segOn]} accessibilityRole="tab" accessibilityState={{ selected: on }}>
                <Text style={[styles.segText, on && styles.segTextOn]}>{m.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
      {mode === 'nearby'
        ? <NearbyPanel navigation={navigation} onRandom={() => setMode('random')} />
        : <RandomPanel navigation={navigation} />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 8, gap: 10 },
  title: { fontSize: 26, fontWeight: '800', color: color.text },
  seg: { flexDirection: 'row', alignSelf: 'stretch', padding: 3, borderRadius: radius.pill, backgroundColor: color.surface2, borderWidth: 1, borderColor: color.line },
  segItem: { flex: 1, height: 36, paddingHorizontal: 14, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: color.surface, shadowColor: '#1F1A1C', shadowOpacity: 0.08, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
  segText: { fontSize: 14, fontWeight: '600', color: color.textSub },
  segTextOn: { color: color.primary, fontWeight: '800' },
});
