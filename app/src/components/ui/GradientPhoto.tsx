/** 사진 자리 — 예시 데이터라 실제 사진 대신 그라데이션 + 글자 */
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { Photo } from '@shared/types';
import { Icon } from '@/components/ui/Icon';

export function GradientPhoto({ photo, style, fontSize = 64, round }: { photo?: Photo; style?: ViewStyle; fontSize?: number; round?: boolean }) {
  const colors = photo?.colors ?? ['#ddd', '#bbb'];
  return (
    <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.box, round && { borderRadius: 999 }, style]}>
      {/* 글자(이니셜)가 없거나 예전 이모지 표시면 선 아이콘 */}
      {!photo?.label || photo.label === '📷' || photo.label === '🎬'
        ? <Icon name={photo?.label === '🎬' ? 'video' : 'camera'} size={Math.round(fontSize * 0.8)} color="rgba(255,255,255,.9)" strokeWidth={1.6} />
        : <Text style={[styles.label, { fontSize }]}>{photo.label}</Text>}
    </LinearGradient>
  );
}

export function Avatar({ photo, size = 48 }: { photo?: Photo; size?: number }) {
  return (
    <View style={{ width: size, height: size }}>
      <GradientPhoto photo={photo} round fontSize={size * 0.42} style={{ width: size, height: size }} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  label: { color: '#fff', fontWeight: '800', textShadowColor: 'rgba(0,0,0,0.15)', textShadowRadius: 4 },
});
