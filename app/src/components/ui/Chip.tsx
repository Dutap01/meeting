/** 관심사 칩 — 공통 관심사는 채움, 나머지는 선 */
import { Pressable, StyleSheet, Text } from 'react-native';
import { color, radius } from '@/theme';

export function Chip({ label, on, onPress, small }: { label: string; on?: boolean; onPress?: () => void; small?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? 'checkbox' : undefined} accessibilityState={{ checked: !!on }}
      style={[styles.chip, small && { height: 28, paddingHorizontal: 10 }, on && styles.on]}>
      <Text style={[styles.text, small && { fontSize: 12 }, on && { color: color.primary, fontWeight: '700' }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: { height: 34, paddingHorizontal: 14, borderRadius: radius.pill, borderWidth: 1, borderColor: color.lineStrong, backgroundColor: color.surface, justifyContent: 'center' },
  on: { borderColor: color.primary, backgroundColor: color.primarySoft },
  text: { fontSize: 14, color: color.text },
});
