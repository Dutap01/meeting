/** 말풍선 — 내 것은 오른쪽(코랄), 상대는 왼쪽. 안 읽었으면 「1」 */
import { StyleSheet, Text, View } from 'react-native';
import type { Message } from '@shared/types';
import { GradientPhoto } from '@/components/ui/GradientPhoto';
import { Icon } from '@/components/ui/Icon';
import { chatTime } from '@/lib/time';
import { color } from '@/theme';

/** 운영팀 안내의 보낸 사람 표시 (관리자가 신고 건에서 보냄) */
export const OPS_SENDER = 'ops';

export function Bubble({ m, mine, showTime }: { m: Message; mine: boolean; showTime: boolean }) {
  if (m.kind === 'SYSTEM' && m.senderId === OPS_SENDER) {
    return (
      <View style={styles.ops} accessibilityRole="alert" accessibilityLabel={`운영팀 안내. ${m.text}`}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Icon name="shield" size={16} color={color.primary} />
          <Text style={styles.opsH}>운영팀 안내</Text>
          <Text style={styles.time}>{chatTime(m.sentAt)}</Text>
        </View>
        <Text style={styles.opsT}>{m.text}</Text>
      </View>
    );
  }
  if (m.kind === 'SYSTEM') return <Text style={styles.system}>{m.text}</Text>;
  const media = m.kind === 'IMAGE' || m.kind === 'VIDEO';
  return (
    <View style={[styles.row, mine ? { justifyContent: 'flex-end' } : null]}>
      {mine && (
        <View style={styles.side}>
          {!m.read && <Text style={styles.unread} accessibilityLabel="안 읽음">1</Text>}
          {showTime && <Text style={styles.time}>{chatTime(m.sentAt)}</Text>}
        </View>
      )}
      {media ? (
        <View style={styles.media}>
          <GradientPhoto photo={{ id: m.id, colors: m.media?.colors ?? ['#ddd', '#bbb'], label: m.media?.label ?? '' }} fontSize={44} style={{ width: 180, height: 200 }} />
          {m.kind === 'VIDEO' && <Text style={styles.play}>▶ {m.media?.durationSec ?? 0}초</Text>}
        </View>
      ) : (
        <Text style={[styles.bubble, mine ? styles.me : styles.you]}>{m.text}</Text>
      )}
      {!mine && showTime && <View style={styles.side}><Text style={styles.time}>{chatTime(m.sentAt)}</Text></View>}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: 6, marginVertical: 2 },
  side: { alignItems: 'flex-end', gap: 1 },
  bubble: { maxWidth: 250, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 18, fontSize: 15, lineHeight: 21, overflow: 'hidden' },
  me: { backgroundColor: color.bubbleMe, color: '#fff', borderBottomRightRadius: 6 },
  you: { backgroundColor: color.bubbleYou, color: color.text, borderBottomLeftRadius: 6 },
  unread: { color: color.primary, fontSize: 11, fontWeight: '800' },
  time: { color: color.textMuted, fontSize: 10 },
  media: { borderRadius: 16, overflow: 'hidden' },
  play: { position: 'absolute', bottom: 8, right: 8, color: '#fff', backgroundColor: 'rgba(0,0,0,0.45)', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, fontSize: 12, overflow: 'hidden' },
  ops: { alignSelf: 'stretch', marginVertical: 10, marginHorizontal: 8, padding: 14, gap: 6, borderRadius: 14, borderWidth: 1, borderColor: color.primary, backgroundColor: color.primarySoft },
  opsH: { fontSize: 13, fontWeight: '800', color: color.primary, flex: 1 },
  opsT: { fontSize: 14, lineHeight: 20, color: color.text },
  system: { alignSelf: 'center', textAlign: 'center', color: color.textSub, backgroundColor: color.surface2, fontSize: 12, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12, marginVertical: 10, overflow: 'hidden', maxWidth: '90%' },
});
