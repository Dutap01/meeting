/** 공지사항 — 고정 공지 먼저 · 눌러서 펼치면 읽음 처리 (알림에서 빠짐) */
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useData } from '@/stores/useDataStore';
import { useSession } from '@/stores/useSessionStore';
import { Screen } from '@/components/common/Screen';
import { listTime } from '@/lib/time';
import { useNotices } from '@/lib/support';
import { color, radius } from '@/theme';
import type { RootParams } from '@/navigation/types';
import { Icon } from '@/components/ui/Icon';

const TAG_COLOR: Record<string, string> = { 공지: color.primary, 이벤트: '#B86A00', 업데이트: '#1F8A46', 점검: '#6E6E73' };

export default function NoticeScreen({ navigation, route }: NativeStackScreenProps<RootParams, 'Notice'>) {
  const me = useSession((s) => s.memberId)!;
  const data = useData();
  const read = data.noticeRead[me] ?? [];
  const [open, setOpen] = useState<string | null>(route.params?.id ?? null);
  if (route.params?.id && !read.includes(route.params.id)) setTimeout(() => data.readNotice(me, route.params!.id!), 0);
  const list = useNotices();

  return (
    <Screen title="공지사항" onBack={() => navigation.goBack()}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }}>
        {list.map((n) => {
          const on = open === n.id;
          const isNew = !read.includes(n.id);
          return (
            <Pressable key={n.id} style={styles.card} onPress={() => { setOpen(on ? null : n.id); data.readNotice(me, n.id); }} accessibilityRole="button" accessibilityState={{ expanded: on }} accessibilityLabel={n.title}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                {n.pinned && <Icon name="pin2" size={14} color={color.primary} />}
                <Text style={[styles.tag, { color: TAG_COLOR[n.tag] }]}>{n.tag}</Text>
                {isNew && <Text style={styles.new}>N</Text>}
                <Text style={styles.time}>{listTime(n.at)}</Text>
              </View>
              <Text style={styles.t}>{n.title}</Text>
              {on && <Text style={styles.body}>{n.body}</Text>}
            </Pressable>
          );
        })}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: color.surface, borderRadius: radius.l, padding: 16, gap: 6, borderWidth: 1, borderColor: color.line },
  tag: { fontSize: 12, fontWeight: '800' },
  new: { fontSize: 10, fontWeight: '900', color: '#fff', backgroundColor: color.primary, borderRadius: 8, paddingHorizontal: 5, overflow: 'hidden' },
  time: { marginLeft: 'auto', fontSize: 12, color: color.textMuted },
  t: { fontSize: 15, fontWeight: '700', color: color.text },
  body: { fontSize: 14, color: color.textSub, lineHeight: 21, marginTop: 4 },
});
