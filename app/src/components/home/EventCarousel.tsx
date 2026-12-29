/**
 * 이벤트 배너 슬라이드 — 홈 고정 머리(이름 · 알림 · 내 정보) 바로 아래. 관리자 「이벤트 관리」 에서 만든 배너(켜짐 · 기간 안)를 4초마다 넘긴다.
 * 손으로 넘겨도 되고, 누르면 배너에 정한 화면으로 간다.
 * 끝없이 돈다 — 마지막에서 오른쪽으로 넘기면 첫 번째, 첫 번째에서 왼쪽으로 넘기면 마지막.
 *   [마지막 복사본, 1, 2, …, n, 첫 번째 복사본] 으로 그리고, 복사본에 멈추면 진짜 자리로 애니메이션 없이 옮긴다.
 */
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type ScrollViewInstance, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { EventBanner } from '@shared/events';
import { useEvents } from '@/lib/events';
import { radius } from '@/theme';

export function EventCarousel({ onOpen }: { onOpen: (e: EventBanner) => void }) {
  const events = useEvents();
  const ref = useRef<ScrollViewInstance>(null);
  const settle = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [w, setW] = useState(0);
  const [idx, setIdx] = useState(0);
  const n = events.length;
  const loop = n > 1;
  /** 화면에 그리는 순서 — 여러 장이면 앞뒤에 복사본 */
  const slides = loop ? [events[n - 1], ...events, events[0]] : events;

  /** 진짜 i 번째(0부터) 배너로 — 여러 장이면 복사본 때문에 한 칸 밀림 */
  const go = (i: number, animated: boolean) => ref.current?.scrollTo({ x: (loop ? i + 1 : i) * w, animated });

  // 처음 · 크기 바뀔 때 · 배너 수가 바뀔 때 — 첫 번째 배너에 맞춘다
  useEffect(() => { if (w) { setIdx(0); go(0, false); } }, [w, n]); // eslint-disable-line react-hooks/exhaustive-deps

  // 4초마다 다음 — 손으로 넘기면 다시 4초부터
  useEffect(() => {
    if (!loop || !w) return;
    const t = setTimeout(() => go(idx + 1, true), 4000);
    return () => clearTimeout(t);
  }, [idx, loop, w]); // eslint-disable-line react-hooks/exhaustive-deps

  /** 스크롤이 멈추면 몇 번째인지 정하고, 복사본이면 진짜 자리로 옮긴다 */
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!w) return;
    const x = e.nativeEvent.contentOffset.x;
    if (settle.current) clearTimeout(settle.current);
    settle.current = setTimeout(() => {
      const page = Math.round(x / w);
      if (!loop) return setIdx(page);
      if (page === 0) { go(n - 1, false); return setIdx(n - 1); }
      if (page === n + 1) { go(0, false); return setIdx(0); }
      setIdx(page - 1);
    }, 120);
  };
  useEffect(() => () => { if (settle.current) clearTimeout(settle.current); }, []);

  if (!n) return null;
  const onLayout = (e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width);

  return (
    <View onLayout={onLayout} style={styles.wrap} accessibilityLabel="이벤트 배너">
      {w > 0 && (
        <ScrollView ref={ref} horizontal pagingEnabled showsHorizontalScrollIndicator={false} onScroll={onScroll} scrollEventThrottle={16} contentOffset={{ x: loop ? w : 0, y: 0 }}>
          {slides.map((e, i) => (
            // 앞뒤 복사본은 화면 읽기 · 테스트에서 빼고 진짜 배너만 이름을 단다
            <Pressable key={`${e.id}-${i}`} onPress={() => onOpen(e)} style={{ width: w }}
              {...(loop && (i === 0 || i === n + 1)
                ? { accessible: false, accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' as const, 'aria-hidden': true }
                : { accessibilityRole: 'button' as const, accessibilityLabel: `이벤트 ${e.title}` })}>
              <LinearGradient colors={e.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.slide}>
                <Text style={styles.tag}>EVENT</Text>
                <Text style={styles.title} numberOfLines={1}>{e.title}</Text>
                <Text style={styles.sub} numberOfLines={2}>{e.sub}</Text>
              </LinearGradient>
            </Pressable>
          ))}
        </ScrollView>
      )}
      {loop && (
        <View style={styles.dots} pointerEvents="none">
          {events.map((e, i) => <View key={e.id} style={[styles.dot, i === idx && styles.dotOn]} />)}
          <Text style={styles.count}>{idx + 1} / {n}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderRadius: radius.l, overflow: 'hidden' },
  slide: { minHeight: 112, justifyContent: 'center', paddingHorizontal: 20, paddingTop: 14, paddingBottom: 26, gap: 4 },
  tag: { alignSelf: 'flex-start', fontSize: 10, fontWeight: '900', letterSpacing: 1, color: '#fff', backgroundColor: 'rgba(255,255,255,.25)', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 999, overflow: 'hidden' },
  title: { fontSize: 18, fontWeight: '800', color: '#fff' },
  sub: { fontSize: 13, color: 'rgba(255,255,255,.92)', lineHeight: 18 },
  dots: { position: 'absolute', bottom: 8, left: 20, right: 14, flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,.5)' },
  dotOn: { width: 16, backgroundColor: '#fff' },
  count: { marginLeft: 'auto', fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,.9)' },
});
