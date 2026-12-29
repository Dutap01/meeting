/** 알림 — 홈 오른쪽 위 알림(종) 버튼. 해야 할 일(프로필 · 사용량)은 위에 고정, 나머지는 최신순 · 누르면 그 화면으로 */
import { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useData } from '@/stores/useDataStore';
import { useSession } from '@/stores/useSessionStore';
import { Screen } from '@/components/common/Screen';
import { Avatar } from '@/components/ui/GradientPhoto';
import { useNotifications } from '@/lib/notifications';
import { listTime } from '@/lib/time';
import { color, radius } from '@/theme';
import type { RootParams } from '@/navigation/types';
import { Icon } from '@/components/ui/Icon';

export default function NotificationsScreen({ navigation }: NativeStackScreenProps<RootParams, 'Notifications'>) {
  const me = useSession((s) => s.memberId)!;
  const data = useData();
  const { list } = useNotifications(me);
  // 열면 「다 봤어요」 — 나갈 때 기록해서 이번에 본 새 알림 표시는 남긴다
  useEffect(() => () => data.seeNotifications(me), []); // eslint-disable-line react-hooks/exhaustive-deps
  const todo = list.filter((n) => n.todo);
  const rest = list.filter((n) => !n.todo);

  const Row = ({ n }: { n: (typeof list)[number] }) => {
    const m = n.memberId ? data.memberOf(n.memberId) : undefined;
    return (
      <Pressable onPress={() => n.route && (navigation.navigate as (r: string, p?: object) => void)(n.route, n.params)} style={[styles.row, n.todo && styles.todo, n.isNew && styles.new]} accessibilityRole="button" accessibilityLabel={n.title}>
        {m ? <Avatar photo={m.photos[0]} size={44} /> : <View style={styles.icon}><Icon name={n.icon} size={22} color={color.primary} /></View>}
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.t} numberOfLines={2}>{n.title}</Text>
          <Text style={styles.b} numberOfLines={n.kind === 'ops' ? undefined : 2}>{n.body}</Text>
          {!n.todo && <Text style={styles.time}>{listTime(n.at)}</Text>}
        </View>
        {n.isNew && <View style={styles.dot} />}
        <Text style={{ color: color.textMuted }}>›</Text>
      </Pressable>
    );
  };

  return (
    <Screen title="알림" onBack={() => navigation.goBack()}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }}>
        {todo.length > 0 && <Text style={styles.h}>해야 할 일</Text>}
        {todo.map((n) => <Row key={n.id} n={n} />)}
        <Text style={styles.h}>새 소식</Text>
        {rest.length === 0 && <View style={styles.empty}><Icon name="bell" size={40} color={color.textMuted} strokeWidth={1.5} /><Text style={styles.b}>새 알림이 없어요</Text></View>}
        {rest.map((n) => <Row key={n.id} n={n} />)}
        <Pressable onPress={() => navigation.navigate('Main', { screen: 'My' })}><Text style={styles.set}>알림 받을 항목은 내 정보 › 알림에서 바꿀 수 있어요</Text></Pressable>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  h: { fontSize: 13, fontWeight: '800', color: color.textSub, marginTop: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: radius.l, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line },
  todo: { borderColor: color.primary, backgroundColor: '#FFF7F5' },
  new: { backgroundColor: '#FFFDF7' },
  icon: { width: 44, height: 44, borderRadius: 22, backgroundColor: color.primarySoft, alignItems: 'center', justifyContent: 'center' },
  t: { fontSize: 15, fontWeight: '700', color: color.text },
  b: { fontSize: 13, color: color.textSub, lineHeight: 18 },
  time: { fontSize: 12, color: color.textMuted },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: color.primary },
  empty: { alignItems: 'center', gap: 8, paddingVertical: 40 },
  set: { textAlign: 'center', fontSize: 12, color: color.textMuted, marginTop: 12 },
});
