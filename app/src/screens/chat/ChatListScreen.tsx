/** 채팅 목록 — 최근 대화 순 · 안 읽은 수 */
import { useMemo } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useData } from '@/stores/useDataStore';
import { useSession } from '@/stores/useSessionStore';
import { Screen } from '@/components/common/Screen';
import { Avatar } from '@/components/ui/GradientPhoto';
import { listTime } from '@/lib/time';
import { color } from '@/theme';
import type { RootParams, TabParams } from '@/navigation/types';
import { Icon } from '@/components/ui/Icon';

type Props = CompositeScreenProps<BottomTabScreenProps<TabParams, 'Chats'>, NativeStackScreenProps<RootParams>>;

export default function ChatListScreen({ navigation }: Props) {
  const me = useSession((s) => s.memberId)!;
  const data = useData();
  const rows = useMemo(() => {
    const blocked = new Set(data.blocks[me] ?? []);
    return data.roomsOf(me)
      .map((room) => {
        const otherId = room.memberIds.find((x) => x !== me)!;
        const other = data.members.find((m) => m.id === otherId);
        const msgs = data.messages.filter((m) => m.roomId === room.id);
        const last = msgs[msgs.length - 1];
        const unread = msgs.filter((m) => m.senderId === otherId && !m.read).length;
        return { room, other, last, unread };
      })
      .filter((r) => r.other && !blocked.has(r.other.id));
  }, [data, me]);

  return (
    <Screen>
      <View style={styles.head}><Text style={styles.title}>채팅</Text></View>
      <FlatList
        data={rows}
        keyExtractor={(r) => r.room.id}
        ListEmptyComponent={<View style={styles.empty}><Icon name="chat" size={44} color={color.textMuted} strokeWidth={1.5} /><Text style={styles.sub}>아직 대화가 없어요. 근처나 랜덤에서 만나 보세요!</Text></View>}
        renderItem={({ item: { room, other, last, unread } }) => (
          <Pressable onPress={() => navigation.navigate('ChatRoom', { roomId: room.id })} style={({ pressed }) => [styles.row, pressed && { backgroundColor: color.surface2 }]} accessibilityRole="button" accessibilityLabel={`${other!.nickname}와 대화${unread ? `, 안 읽은 메시지 ${unread}개` : ''}`}>
            <View>
              <Avatar photo={other!.photos[0]} size={54} />
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={styles.name}>{other!.nickname}</Text>
                <Text style={[styles.tag, room.type === 'RANDOM' && { color: '#4A6FD1', backgroundColor: '#ECF1FD' }]}>{room.type === 'NEARBY' ? '근처' : '랜덤'}</Text>
              </View>
              <Text style={[styles.last, room.status === 'LEFT' && { color: color.textMuted }]} numberOfLines={1}>
                {room.status === 'LEFT' ? '상대가 대화방을 나갔어요' : room.status === 'CLOSED_BY_ADMIN' ? '운영 정책에 따라 종료된 대화예요' : last?.kind === 'IMAGE' ? '사진' : last?.kind === 'VIDEO' ? '동영상' : last?.text ?? ''}
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end', gap: 6 }}>
              <Text style={styles.time}>{listTime(last?.sentAt ?? room.createdAt)}</Text>
              {unread > 0 && <Text style={styles.badge}>{unread}</Text>}
            </View>
          </Pressable>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 10 },
  title: { fontSize: 26, fontWeight: '800', color: color.text },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingVertical: 12 },
  name: { fontSize: 16, fontWeight: '700', color: color.text },
  tag: { fontSize: 11, color: color.primary, backgroundColor: color.primarySoft, paddingHorizontal: 6, paddingVertical: 1, borderRadius: 6, overflow: 'hidden', fontWeight: '700' },
  last: { fontSize: 14, color: color.textSub },
  time: { fontSize: 12, color: color.textMuted },
  badge: { minWidth: 22, height: 22, borderRadius: 11, backgroundColor: color.primary, color: '#fff', fontSize: 12, fontWeight: '800', textAlign: 'center', lineHeight: 22, paddingHorizontal: 6, overflow: 'hidden' },
  empty: { alignItems: 'center', paddingTop: 120, gap: 10 },
  sub: { color: color.textSub, fontSize: 14 },
});
