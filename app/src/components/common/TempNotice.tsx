/** 「프로토타입 · 예시 데이터」 표시 */
import { StyleSheet, Text } from 'react-native';
import { color } from '@/theme';

export function TempNotice({ text = '프로토타입 — 모든 데이터는 예시예요' }: { text?: string }) {
  return <Text style={styles.t}>ⓘ {text}</Text>;
}

const styles = StyleSheet.create({
  t: { backgroundColor: color.warningSoft, color: color.warning, fontSize: 12, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, overflow: 'hidden' },
});
