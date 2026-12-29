/** 짧은 알림 */
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { create } from 'zustand';
import { color } from '@/theme';

export const useToast = create<{ msg: string | null; show: (m: string) => void; clear: () => void }>((set) => ({
  msg: null,
  show: (msg) => set({ msg }),
  clear: () => set({ msg: null }),
}));

export function Toast() {
  const { msg, clear } = useToast();
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(clear, 2200);
    return () => clearTimeout(t);
  }, [msg, clear]);
  if (!msg) return null;
  return (
    <View style={styles.wrap} pointerEvents="none">
      <Text style={styles.toast} accessibilityLiveRegion="polite">{msg}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 100, alignItems: 'center' },
  toast: { backgroundColor: color.text, color: '#fff', paddingHorizontal: 18, paddingVertical: 10, borderRadius: 999, fontWeight: '600', overflow: 'hidden' },
});
