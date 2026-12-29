/** 아래에서 올라오는 시트 · 확인 창 (웹에서도 동작하도록 Alert 대신 씀) */
import type { ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { color, radius } from '@/theme';
import { Icon, type IconName } from '@/components/ui/Icon';

export function Sheet({ visible, onClose, title, children }: { visible: boolean; onClose: () => void; title?: string; children: ReactNode }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.back} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={() => {}}>
          <View style={styles.grip} />
          {title && <Text style={styles.title}>{title}</Text>}
          {children}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export function SheetItem({ label, onPress, danger, icon }: { label: string; onPress: () => void; danger?: boolean; icon?: IconName }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.item, pressed && { backgroundColor: color.surface2 }]} accessibilityRole="button">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        {icon && <Icon name={icon} size={20} color={danger ? color.danger : color.textSub} />}
        <Text style={[styles.itemText, danger && { color: color.danger }]}>{label}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  back: { flex: 1, backgroundColor: color.overlay, justifyContent: 'flex-end' },
  sheet: { backgroundColor: color.surface, borderTopLeftRadius: radius.l, borderTopRightRadius: radius.l, padding: 20, paddingBottom: 34 },
  grip: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: color.lineStrong, marginBottom: 14 },
  title: { fontSize: 18, fontWeight: '800', color: color.text, marginBottom: 10 },
  item: { paddingVertical: 15, paddingHorizontal: 6, borderRadius: radius.s },
  itemText: { fontSize: 16, color: color.text, fontWeight: '600' },
});
