/** 화면 틀 — 안전 영역 + 바탕색 + (선택) 제목줄 */
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { color } from '@/theme';

export function Screen({ children, title, right, onBack, edges = ['top'] }: {
  children: ReactNode; title?: string; right?: ReactNode; onBack?: () => void; edges?: ('top' | 'bottom')[];
}) {
  return (
    <SafeAreaView style={styles.safe} edges={edges}>
      {(title || onBack) && (
        <View style={styles.head}>
          {onBack ? (
            <Pressable onPress={onBack} hitSlop={12} accessibilityRole="button" accessibilityLabel="뒤로"><Text style={styles.back}>‹</Text></Pressable>
          ) : <View style={{ width: 24 }} />}
          <Text style={styles.title} numberOfLines={1}>{title}</Text>
          <View style={{ minWidth: 24, alignItems: 'flex-end' }}>{right}</View>
        </View>
      )}
      <View style={{ flex: 1 }}>{children}</View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: color.bg },
  head: { height: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: color.line, backgroundColor: color.surface },
  back: { fontSize: 32, lineHeight: 34, color: color.text, width: 24 },
  title: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '700', color: color.text },
});
