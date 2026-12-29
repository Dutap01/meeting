/**
 * 이용 정지 화면 — 관리자가 정지(7일 · 30일) 또는 영구 정지한 회원은 로그인해도 이 화면만 본다.
 * 정지 중: 고객센터(1:1 문의)만 쓸 수 있다 · 영구 정지: 고객센터 메일로 이의 제기만.
 * 관리자가 풀거나 기간이 끝나면 바로 원래 화면으로 돌아간다 (lib/sanctions).
 * 처리 메모 같은 운영 내용은 보여 주지 않는다 (정책 6장 — 결과 수준만).
 */
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SANCTION_LEVELS } from '@shared/constants';
import { suspensionText } from '@shared/safety';
import { useSession } from '@/stores/useSessionStore';
import { useData } from '@/stores/useDataStore';
import { useSanctions, statusOf } from '@/lib/sanctions';
import { Screen } from '@/components/common/Screen';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { color, radius } from '@/theme';
import type { RootParams } from '@/navigation/types';

export default function SuspendedScreen({ navigation }: NativeStackScreenProps<RootParams, 'Suspended'>) {
  const me = useSession((s) => s.memberId)!;
  const setMember = useSession((s) => s.setMember);
  const m = useData((s) => s.memberOf(me));
  const s = useSanctions((x) => x.snap?.members[me]);
  const status = m ? statusOf(m) : 'BANNED';
  const banned = status === 'BANNED';
  const { title, period } = suspensionText(status, s?.until);

  return (
    <Screen edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.body}>
        <View style={[styles.badge, banned && styles.badgeBan]}><Icon name="lock" size={34} color={banned ? color.danger : color.warning} /></View>
        <Text style={styles.h} accessibilityRole="header">{title}</Text>
        <Text style={styles.p}>{m?.nickname ?? '회원'} 님의 계정은 운영 정책 위반이 확인되어 이용이 제한됐어요.</Text>

        <View style={styles.card}>
          <Row k="조치" v={s?.level ? SANCTION_LEVELS[s.level].label : banned ? '영구 정지' : '이용 정지'} />
          <Row k="기간" v={period} />
          <Row k="이용 제한" v={banned ? '모든 기능 · 다시 가입' : '탐색 · 좋아요 · 대화 · 충전 (고객센터만 이용 가능)'} />
        </View>

        <Text style={styles.note}>
          {banned
            ? '이의가 있으면 고객센터 메일로 알려 주세요. 확인 후 답변 드려요.'
            : '정지 기간이 끝나면 자동으로 다시 이용할 수 있어요. 이의가 있으면 고객센터로 문의해 주세요.'}
        </Text>
      </ScrollView>
      <View style={styles.foot}>
        {!banned && <Button title="고객센터 문의하기" onPress={() => navigation.navigate('Support', { tab: 'ask' })} />}
        <Button title="로그아웃" kind="outline" onPress={() => setMember(null)} />
      </View>
    </Screen>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.k}>{k}</Text>
      <Text style={styles.v}>{v}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { padding: 24, paddingTop: 48, gap: 14, alignItems: 'stretch' },
  badge: { alignSelf: 'center', width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center', backgroundColor: color.warningSoft },
  badgeBan: { backgroundColor: color.dangerSoft },
  h: { fontSize: 22, fontWeight: '800', color: color.text, textAlign: 'center', marginTop: 6 },
  p: { fontSize: 14, color: color.textSub, lineHeight: 21, textAlign: 'center' },
  card: { marginTop: 8, padding: 16, gap: 12, borderRadius: radius.l, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line },
  row: { flexDirection: 'row', gap: 12 },
  k: { width: 64, fontSize: 13, color: color.textMuted, fontWeight: '700' },
  v: { flex: 1, fontSize: 14, color: color.text, lineHeight: 20 },
  note: { fontSize: 13, color: color.textSub, lineHeight: 19 },
  foot: { padding: 16, gap: 10, borderTopWidth: 1, borderTopColor: color.line, backgroundColor: color.surface },
});
