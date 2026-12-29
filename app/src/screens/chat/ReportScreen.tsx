/** 신고 — 사유 선택 + 내용. 대화방에서 하면 최근 메시지가 근거로 첨부되고, 상대는 바로 차단된다 */
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { ReportReason } from '@shared/types';
import { REPORT_EVIDENCE_MAX, REPORT_REASONS } from '@shared/constants';
import { Icon } from '@/components/ui/Icon';
import { useData, useMember } from '@/stores/useDataStore';
import { useSession } from '@/stores/useSessionStore';
import { Screen } from '@/components/common/Screen';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { color, radius } from '@/theme';
import type { RootParams } from '@/navigation/types';

export default function ReportScreen({ route, navigation }: NativeStackScreenProps<RootParams, 'Report'>) {
  const { targetId, roomId } = route.params;
  const me = useSession((s) => s.memberId)!;
  const target = useMember(targetId);
  const report = useData((s) => s.report);
  const toast = useToast((s) => s.show);
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [detail, setDetail] = useState('');
  /** 대화방에서 신고할 때 — 최근 대화를 근거로 함께 보낼지 (기본 켬 · 끄면 운영팀이 대화를 볼 수 없다) */
  const [attach, setAttach] = useState(true);

  const submit = () => {
    if (!reason) return;
    report(me, targetId, reason, detail.trim() || REPORT_REASONS[reason], roomId, attach);
    toast('신고가 접수됐어요. 처리 결과를 알려 드릴게요.');
    navigation.popToTop();
  };

  return (
    <Screen title="신고하기" onBack={() => navigation.goBack()} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 12 }}>
        <Text style={styles.h}>{target?.nickname} 님을 신고하는 이유를 골라 주세요</Text>
        {(Object.keys(REPORT_REASONS) as ReportReason[]).map((r) => (
          <Pressable key={r} onPress={() => setReason(r)} style={[styles.opt, reason === r && styles.on]} accessibilityRole="radio" accessibilityState={{ checked: reason === r }}>
            <View style={[styles.radio, reason === r && { borderColor: color.primary, borderWidth: 6 }]} />
            <Text style={[styles.optText, reason === r && { color: color.primary }]}>{REPORT_REASONS[r]}</Text>
          </Pressable>
        ))}
        <TextInput style={styles.input} multiline placeholder="자세한 내용 (선택)" placeholderTextColor={color.textMuted} value={detail} onChangeText={setDetail} maxLength={300} />
        {roomId && (
          <Pressable onPress={() => setAttach((v) => !v)} style={[styles.opt, attach && styles.on]} accessibilityRole="checkbox" accessibilityState={{ checked: attach }} accessibilityLabel="최근 대화 함께 보내기">
            <View style={[styles.check, attach && styles.checkOn]}>{attach && <Icon name="check" size={14} color="#fff" strokeWidth={2.6} />}</View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[styles.optText, attach && { color: color.primary }]}>최근 대화 {REPORT_EVIDENCE_MAX}개 함께 보내기</Text>
              <Text style={styles.p}>운영팀은 이렇게 첨부된 대화만 볼 수 있어요. 열람 기록이 남고, 그 밖의 대화는 보지 않아요.</Text>
            </View>
          </Pressable>
        )}
        <Text style={styles.p}>신고하면 상대가 바로 차단돼 서로 보이지 않아요. 필요하면 운영팀이 안내 메시지를 보낼 수 있어요.</Text>
      </ScrollView>
      <View style={{ padding: 16, borderTopWidth: 1, borderTopColor: color.line }}><Button title="신고 접수" kind="danger" disabled={!reason} onPress={submit} /></View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  h: { fontSize: 18, fontWeight: '800', color: color.text, marginBottom: 4 },
  opt: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: radius.m, borderWidth: 1, borderColor: color.line, backgroundColor: color.surface },
  on: { borderColor: color.primary, backgroundColor: color.primarySoft },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: color.lineStrong },
  optText: { fontSize: 15, fontWeight: '600', color: color.text },
  input: { minHeight: 100, borderRadius: radius.m, borderWidth: 1, borderColor: color.lineStrong, backgroundColor: color.surface, padding: 14, fontSize: 15, textAlignVertical: 'top', color: color.text },
  check: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: color.lineStrong, alignItems: 'center', justifyContent: 'center' },
  checkOn: { backgroundColor: color.primary, borderColor: color.primary },
  p: { fontSize: 13, color: color.textSub, lineHeight: 19 },
});
