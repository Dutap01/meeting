/**
 * 하트 로딩 — 회색 하트가 아래에서부터 빨간색으로 차오르고, 다 차면 다시 처음부터.
 * 앱을 처음 열 때(저장된 데이터 읽는 동안) · 버튼 처리 중 · 찾는 중에 쓴다.
 */
import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { color } from '@/theme';

export function HeartLoader({ size = 64, label }: { size?: number; label?: string }) {
  const fill = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(fill, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.quad), useNativeDriver: false }),
      Animated.delay(180),
      Animated.timing(fill, { toValue: 0, duration: 0, useNativeDriver: false }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [fill]);
  const box = { width: size, height: size };
  // 하트 글자는 글꼴 위아래 여백이 있어서, 칸 높이에 맞춰 크기 · 위치를 고정한다
  const glyph = { fontSize: size * 0.95, lineHeight: size, width: size, height: size };
  return (
    <View style={{ alignItems: 'center', gap: 10 }} accessibilityRole="progressbar" accessibilityLabel={label ?? '불러오는 중'}>
      <View style={box}>
        <Text style={[styles.heart, glyph, { color: color.lineStrong }]}>♥</Text>
        <Animated.View style={[styles.mask, { height: fill.interpolate({ inputRange: [0, 1], outputRange: [0, size] }) }]}>
          <Text style={[styles.heart, glyph, { color: color.primary, position: 'absolute', bottom: 0 }]}>♥</Text>
        </Animated.View>
      </View>
      {label ? <Text style={styles.label}>{label}</Text> : null}
    </View>
  );
}

/** 화면 전체 로딩 */
export function HeartLoaderScreen({ label = '불러오는 중…' }: { label?: string }) {
  return (
    <View style={styles.screen}>
      <HeartLoader size={84} label={label} />
    </View>
  );
}

const styles = StyleSheet.create({
  heart: { textAlign: 'center', includeFontPadding: false },
  mask: { position: 'absolute', left: 0, right: 0, bottom: 0, overflow: 'hidden' },
  label: { fontSize: 14, color: color.textSub, fontWeight: '600' },
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: color.bg },
});
