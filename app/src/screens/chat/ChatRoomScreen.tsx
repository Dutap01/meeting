/** 대화방 — 실시간 메시지(예시) · 읽음 표시 · 사진 · 동영상 · 신고 · 차단 · 나가기 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import * as ImagePicker from 'expo-image-picker';
import { useData, useMember } from '@/stores/useDataStore';
import { useSession } from '@/stores/useSessionStore';
import { Screen } from '@/components/common/Screen';
import { Bubble } from '@/components/chat/Bubble';
import { Avatar } from '@/components/ui/GradientPhoto';
import { Sheet, SheetItem } from '@/components/ui/Sheet';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { checkMessage } from '@shared/filter';
import { useFilterSettings } from '@/lib/filter';
import { color, radius } from '@/theme';
import type { RootParams } from '@/navigation/types';
import { Icon } from '@/components/ui/Icon';
import type { Message } from '@shared/types';
import { useMyOps } from '@/lib/support';
import { OPS_SENDER } from '@/components/chat/Bubble';

const PHOTO_COLORS: [string, string][] = [['#A1C4FD', '#C2E9FB'], ['#FDCB82', '#F78CA0'], ['#84FAB0', '#8FD3F4']];

export default function ChatRoomScreen({ route, navigation }: NativeStackScreenProps<RootParams, 'ChatRoom'>) {
  const { roomId } = route.params;
  const me = useSession((s) => s.memberId)!;
  const data = useData();
  const toast = useToast((s) => s.show);
  const filter = useFilterSettings();
  const room = data.matches.find((m) => m.id === roomId);
  const otherId = room?.memberIds.find((x) => x !== me);
  const other = useMember(otherId);
  const ops = useMyOps(me);
  const msgs = useMemo(() => {
    const own = data.messages.filter((m) => m.roomId === roomId);
    const fromOps: Message[] = ops.filter((o) => o.target === 'BOTH' && o.roomId === roomId)
      .map((o) => ({ id: 'ops-' + o.id, roomId, senderId: OPS_SENDER, kind: 'SYSTEM', text: o.text, sentAt: o.at, read: true }));
    return fromOps.length ? [...own, ...fromOps].sort((a, b) => a.sentAt.localeCompare(b.sentAt)) : own;
  }, [data.messages, roomId, ops]);
  const [text, setText] = useState('');
  const [menu, setMenu] = useState(false);
  const [attach, setAttach] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const list = useRef<FlatList>(null);
  const closed = room?.status !== 'ACTIVE';

  // 화면에 있는 동안 상대 메시지를 읽음으로 — 다른 화면의 「1」이 사라진다
  useEffect(() => {
    if (otherId) data.markRead(me, roomId);
  }, [msgs.length, me, roomId, otherId, data]);

  useEffect(() => {
    const t = setTimeout(() => list.current?.scrollToEnd({ animated: true }), 50);
    return () => clearTimeout(t);
  }, [msgs.length]);

  if (!room || !other) return <Screen title="대화" onBack={() => navigation.goBack()}><Text style={{ padding: 20 }}>대화방을 찾을 수 없어요.</Text></Screen>;

  const send = () => {
    const t = text.trim();
    if (!t) return;
    // 관리자 금지어 설정 — 전화번호 · 계좌 · 메신저 아이디 등. BLOCK = 안 보냄 · MASK = *** 로 가려서 보냄
    const { hits, masked } = checkMessage(t, filter);
    if (hits.length) {
      data.logFilter(me, roomId, hits, filter.action);
      if (filter.action === 'BLOCK') return toast(`보낼 수 없는 내용이 있어요 — ${hits.join(' · ')}`);
      toast(`일부 내용을 가려서 보냈어요 — ${hits.join(' · ')}`);
      data.send(me, roomId, { kind: 'TEXT', text: masked });
      setText('');
      return;
    }
    data.send(me, roomId, { kind: 'TEXT', text: t });
    setText('');
  };

  const sendMedia = async (kind: 'IMAGE' | 'VIDEO') => {
    setAttach(false);
    try {
      const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: [kind === 'IMAGE' ? 'images' : 'videos'], quality: 0.5 });
      if (r.canceled) return;
    } catch {
      /* 웹 · 권한 제약 — 예시 이미지로 보낸다 */
    }
    // 프로토타입: 고른 파일은 올리지 않고 예시 이미지로 보낸다 (서버 · 저장소 없음)
    const c = PHOTO_COLORS[msgs.length % PHOTO_COLORS.length];
    data.send(me, roomId, kind === 'IMAGE' ? { kind, media: { colors: c, label: '' } } : { kind, media: { colors: c, label: '🎬', durationSec: 12 } });
  };

  return (
    <Screen
      edges={['top', 'bottom']}
      onBack={() => navigation.goBack()}
      title={other.nickname}
      right={<Pressable onPress={() => setMenu(true)} hitSlop={12} accessibilityRole="button" accessibilityLabel="대화방 메뉴"><Text style={{ fontSize: 22, color: color.text }}>⋯</Text></Pressable>}
    >
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={styles.peer} onPress={() => navigation.navigate('Profile', { memberId: other.id })}>
          <Avatar photo={other.photos[0]} size={34} />
          <Text style={styles.peerText}>프로필 보기 ›</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 }}><Icon name="lock" size={12} color={color.textMuted} /><Text style={styles.lock}>대화는 암호화되어 저장돼요</Text></View>
        </Pressable>
        <FlatList
          ref={list}
          data={msgs}
          keyExtractor={(m) => m.id}
          contentContainerStyle={{ padding: 14, paddingBottom: 8 }}
          renderItem={({ item, index }) => {
            const next = msgs[index + 1];
            const showTime = !next || next.senderId !== item.senderId || next.sentAt.slice(0, 16) !== item.sentAt.slice(0, 16);
            return <Bubble m={item} mine={item.senderId === me} showTime={showTime} />;
          }}
        />
        {closed ? (
          <View style={styles.closed}><Text style={{ color: color.textSub }}>{room.status === 'LEFT' ? '대화가 끝났어요. 메시지를 보낼 수 없어요.' : '운영 정책에 따라 종료된 대화예요.'}</Text></View>
        ) : (
          <View style={styles.inputRow}>
            <Pressable onPress={() => setAttach(true)} style={styles.plus} accessibilityRole="button" accessibilityLabel="사진 · 동영상 보내기"><Text style={{ fontSize: 24, color: color.textSub }}>＋</Text></Pressable>
            <TextInput style={styles.input} value={text} onChangeText={setText} placeholder="메시지 보내기" placeholderTextColor={color.textMuted} onSubmitEditing={send} returnKeyType="send" accessibilityLabel="메시지" />
            <Pressable onPress={send} disabled={!text.trim()} style={[styles.send, !text.trim() && { opacity: 0.4 }]} accessibilityRole="button" accessibilityLabel="보내기"><Text style={{ color: '#fff', fontWeight: '800' }}>↑</Text></Pressable>
          </View>
        )}
      </KeyboardAvoidingView>

      <Sheet visible={attach} onClose={() => setAttach(false)} title="보내기">
        <SheetItem icon="image" label="사진" onPress={() => sendMedia('IMAGE')} />
        <SheetItem icon="video" label="동영상 (60초까지)" onPress={() => sendMedia('VIDEO')} />
      </Sheet>

      <Sheet visible={menu} onClose={() => setMenu(false)} title={other.nickname}>
        <SheetItem icon="user" label="프로필 보기" onPress={() => { setMenu(false); navigation.navigate('Profile', { memberId: other.id }); }} />
        <SheetItem icon="flag" label="신고하기" danger onPress={() => { setMenu(false); navigation.navigate('Report', { targetId: other.id, roomId }); }} />
        <SheetItem icon="ban" label="차단하기" danger onPress={() => { setMenu(false); data.block(me, other.id); toast('차단했어요. 서로 보이지 않아요.'); navigation.goBack(); }} />
        {!closed && <SheetItem icon="exit" label="대화방 나가기" danger onPress={() => { setMenu(false); setConfirmLeave(true); }} />}
      </Sheet>

      <Sheet visible={confirmLeave} onClose={() => setConfirmLeave(false)} title="대화방을 나갈까요?">
        <Text style={{ color: color.textSub, marginBottom: 16 }}>나가면 대화 목록에서 사라지고 다시 들어올 수 없어요. 상대에게 「나갔어요」가 표시돼요.</Text>
        <Button title="나가기" kind="danger" onPress={() => { data.leave(me, roomId); setConfirmLeave(false); toast('대화방을 나갔어요.'); navigation.goBack(); }} />
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  peer: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: color.surface, borderBottomWidth: 1, borderBottomColor: color.line },
  peerText: { fontSize: 12, color: color.textSub },
  lock: { marginLeft: 'auto', fontSize: 11, color: color.textMuted },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderTopWidth: 1, borderTopColor: color.line, backgroundColor: color.surface },
  plus: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  input: { flex: 1, height: 42, borderRadius: radius.pill, backgroundColor: color.surface2, paddingHorizontal: 16, fontSize: 15, color: color.text },
  send: { width: 40, height: 40, borderRadius: 20, backgroundColor: color.primary, alignItems: 'center', justifyContent: 'center' },
  closed: { padding: 16, alignItems: 'center', borderTopWidth: 1, borderTopColor: color.line, backgroundColor: color.surface },
});
