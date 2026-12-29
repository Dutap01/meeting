/** 고객센터 — 자주 묻는 질문 · 1:1 상담(문의 남기기 · 내 문의 · 답변) · 운영 시간 */
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { FAQS, INQUIRY_CATEGORIES, type InquiryCategory } from '@shared/mocks';
import { useData } from '@/stores/useDataStore';
import { useSession } from '@/stores/useSessionStore';
import { Screen } from '@/components/common/Screen';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { useToast } from '@/components/ui/Toast';
import { listTime } from '@/lib/time';
import { useMyInquiries } from '@/lib/support';
import { color, radius } from '@/theme';
import type { RootParams } from '@/navigation/types';
import { Icon } from '@/components/ui/Icon';

type Tab = 'faq' | 'ask' | 'mine';

export default function SupportScreen({ navigation, route }: NativeStackScreenProps<RootParams, 'Support'>) {
  const me = useSession((s) => s.memberId)!;
  const data = useData();
  const toast = useToast((s) => s.show);
  const [tab, setTab] = useState<Tab>(route.params?.tab ?? 'faq');
  const [faq, setFaq] = useState<number | null>(null);
  const [cat, setCat] = useState<InquiryCategory>(INQUIRY_CATEGORIES[0]);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const mine = useMyInquiries(me);
  const ok = title.trim().length >= 2 && body.trim().length >= 10;

  const submit = () => {
    data.ask(me, cat, title.trim(), body.trim());
    setTitle(''); setBody(''); setTab('mine');
    toast('문의를 보냈어요. 답변이 오면 알림으로 알려 드려요.');
  };

  return (
    <Screen title="고객센터" onBack={() => navigation.goBack()}>
      <View style={styles.seg}>
        {([['faq', '자주 묻는 질문'], ['ask', '1:1 상담'], ['mine', `내 문의 ${mine.length}`]] as const).map(([k, label]) => (
          <Pressable key={k} onPress={() => setTab(k)} style={[styles.segItem, tab === k && styles.segOn]} accessibilityRole="tab" accessibilityState={{ selected: tab === k }}>
            <Text style={[styles.segText, tab === k && styles.segTextOn]}>{label}</Text>
          </Pressable>
        ))}
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }} keyboardShouldPersistTaps="handled">
        {tab === 'faq' && (
          <>
            {FAQS.map((f, i) => (
              <Pressable key={f.q} style={styles.card} onPress={() => setFaq(faq === i ? null : i)} accessibilityRole="button" accessibilityState={{ expanded: faq === i }}>
                <Text style={styles.q}>Q. {f.q}</Text>
                {faq === i && <Text style={styles.a}>{f.a}</Text>}
              </Pressable>
            ))}
            <View style={[styles.card, { alignItems: 'center' }]}>
              <Text style={styles.a}>찾는 답이 없나요?</Text>
              <Button title="1:1 상담 남기기" small onPress={() => setTab('ask')} />
            </View>
          </>
        )}

        {tab === 'ask' && (
          <View style={styles.card}>
            <Text style={styles.label}>문의 종류</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{INQUIRY_CATEGORIES.map((c) => <Chip key={c} small label={c} on={cat === c} onPress={() => setCat(c)} />)}</View>
            <Text style={styles.label}>제목</Text>
            <TextInput value={title} onChangeText={setTitle} placeholder="예) 결제했는데 하트가 안 들어왔어요" style={styles.input} maxLength={40} accessibilityLabel="문의 제목" />
            <Text style={styles.label}>내용 <Text style={{ color: color.textMuted, fontWeight: '500' }}>({body.trim().length}/10자 이상)</Text></Text>
            <TextInput value={body} onChangeText={setBody} placeholder="언제 · 어떤 화면에서 · 무엇이 안 되는지 적어 주세요" multiline style={[styles.input, { height: 120, textAlignVertical: 'top' }]} maxLength={500} accessibilityLabel="문의 내용" />
            <Text style={styles.help}>상담 시간 평일 10:00 ~ 18:00 · 보통 하루 안에 답변해요{'\n'}연락처 · 계좌번호는 적지 마세요</Text>
            <Button title="문의 보내기" disabled={!ok} onPress={submit} />
          </View>
        )}

        {tab === 'mine' && (
          <>
            {mine.length === 0 && <View style={{ alignItems: 'center', gap: 8, paddingVertical: 40 }}><Icon name="headset" size={40} color={color.textMuted} strokeWidth={1.5} /><Text style={styles.a}>남긴 문의가 없어요</Text></View>}
            {mine.map((x) => (
              <View key={x.id} style={styles.card}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text style={[styles.badge, x.status === 'DONE' ? styles.done : styles.wait]}>{x.status === 'DONE' ? '답변 완료' : '답변 대기'}</Text>
                  <Text style={styles.cat}>{x.category}</Text>
                  <Text style={styles.time}>{listTime(x.at)}</Text>
                </View>
                <Text style={styles.q}>{x.title}</Text>
                <Text style={styles.a}>{x.body}</Text>
                {x.answer && <View style={styles.answer}><Text style={styles.ansH}>고객센터 답변</Text><Text style={styles.a}>{x.answer}</Text></View>}
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  seg: { flexDirection: 'row', margin: 16, marginBottom: 0, padding: 4, borderRadius: 999, backgroundColor: color.surface2, borderWidth: 1, borderColor: color.line },
  segItem: { flex: 1, paddingVertical: 9, borderRadius: 999, alignItems: 'center' },
  segOn: { backgroundColor: color.surface },
  segText: { fontSize: 13, fontWeight: '600', color: color.textSub },
  segTextOn: { color: color.text, fontWeight: '800' },
  card: { backgroundColor: color.surface, borderRadius: radius.l, padding: 16, gap: 8, borderWidth: 1, borderColor: color.line },
  q: { fontSize: 15, fontWeight: '700', color: color.text },
  a: { fontSize: 14, color: color.textSub, lineHeight: 21 },
  label: { fontSize: 13, fontWeight: '700', color: color.text, marginTop: 4 },
  input: { borderWidth: 1, borderColor: color.lineStrong, borderRadius: radius.m, padding: 12, fontSize: 15, color: color.text, backgroundColor: color.surface },
  help: { fontSize: 12, color: color.textMuted, lineHeight: 18 },
  badge: { fontSize: 11, fontWeight: '800', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, overflow: 'hidden' },
  wait: { color: '#B86A00', backgroundColor: '#FFF0D6' },
  done: { color: '#1F8A46', backgroundColor: '#E3F5E8' },
  cat: { fontSize: 12, color: color.textSub },
  time: { marginLeft: 'auto', fontSize: 12, color: color.textMuted },
  answer: { marginTop: 4, padding: 12, borderRadius: radius.m, backgroundColor: '#F7F4F2', gap: 4 },
  ansH: { fontSize: 13, fontWeight: '800', color: color.text },
});
