/** 버튼 — 주(그라데이션) · 보조(선) · 위험 */
import { Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { HeartLoader } from './HeartLoader';
import { LinearGradient } from 'expo-linear-gradient';
import { color, grad, radius } from '@/theme';

type Kind = 'primary' | 'outline' | 'danger' | 'ghost';

export function Button({ title, onPress, kind = 'primary', disabled, loading, style, small }: {
  title: string; onPress?: () => void; kind?: Kind; disabled?: boolean; loading?: boolean; style?: ViewStyle; small?: boolean;
}) {
  const h = small ? 40 : 52;
  const textColor = kind === 'primary' || kind === 'danger' ? '#fff' : kind === 'ghost' ? color.textSub : color.text;
  const inner = loading ? <HeartLoader size={small ? 22 : 28} /> : <Text style={[styles.text, { color: textColor, fontSize: small ? 14 : 16 }]}>{title}</Text>;
  return (
    <Pressable onPress={onPress} disabled={disabled || loading} accessibilityRole="button" accessibilityLabel={title}
      style={({ pressed }) => [{ opacity: disabled ? 0.45 : pressed ? 0.85 : 1, borderRadius: radius.pill, overflow: 'hidden' }, style]}>
      {kind === 'primary' ? (
        <LinearGradient colors={grad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.base, { height: h }]}>{inner}</LinearGradient>
      ) : (
        <View style={[styles.base, { height: h }, kind === 'outline' && styles.outline, kind === 'danger' && { backgroundColor: color.danger }]}>{inner}</View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, flexDirection: 'row' },
  outline: { borderWidth: 1, borderColor: color.lineStrong, backgroundColor: color.surface, borderRadius: radius.pill },
  text: { fontWeight: '700' },
});
