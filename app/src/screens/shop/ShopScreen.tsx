/**
 * 충전 — 하트(좋아요) · 랜덤 연결을 개수로 산다 (하트 5개 얼마, 10개 얼마…).
 * 매일 무료 사용량(관리자 요금 설정 — 기본 하트 5 · 랜덤 3)을 먼저 쓰고, 다 쓰면 충전분을 쓴다. 충전분은 기한 없이 남는다.
 * 프로토타입 : 결제 없이 바로 충전 · 가격은 예시. 본 개발 : 앱스토어 · 구글 플레이 인앱 결제(소모성 상품).
 */
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { PACK_KIND, won, type Pack } from '@shared/constants';
import { perUnit } from '@shared/pricing';
import { usePricing } from '@/lib/pricing';
import { useData } from '@/stores/useDataStore';
import { useSession } from '@/stores/useSessionStore';
import { Screen } from '@/components/common/Screen';
import { Button } from '@/components/ui/Button';
import { Sheet } from '@/components/ui/Sheet';
import { useToast } from '@/components/ui/Toast';
import { color, grad, radius, shadow } from '@/theme';
import type { RootParams } from '@/navigation/types';
import { Icon } from '@/components/ui/Icon';

export default function ShopScreen({ navigation }: NativeStackScreenProps<RootParams, 'Shop'>) {
  const me = useSession((s) => s.memberId)!;
  const data = useData();
  const toast = useToast((s) => s.show);
  const pricing = usePricing();
  const q = data.quota(me);
  const [pay, setPay] = useState<Pack | null>(null);

  const section = (kind: Pack['kind']) => {
    const k = PACK_KIND[kind];
    return (
      <View style={{ gap: 8 }}>
        <Text style={styles.h}>{k.name} <Text style={styles.sub}>· {k.desc}</Text></Text>
        <View style={styles.grid}>
          {pricing.packs.filter((p) => p.kind === kind && p.active).map((p) => (
            <Pressable key={p.id} onPress={() => setPay(p)} style={styles.pack} accessibilityRole="button" accessibilityLabel={`${k.name} ${p.amount}${k.unit} ${won(p.price)}`}>
              {p.tag && <Text style={styles.tag}>{p.tag}</Text>}
              <Text style={styles.amt}>{p.amount}<Text style={styles.unit}>{k.unit}</Text></Text>
              <Text style={styles.price}>{won(p.price)}</Text>
              <Text style={styles.per}>{k.unit === '개' ? '개' : '회'}당 {won(perUnit(p))}</Text>
            </Pressable>
          ))}
        </View>
      </View>
    );
  };

  return (
    <Screen title="충전" onBack={() => navigation.goBack()} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 18 }}>
        <LinearGradient colors={grad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
          <Text style={styles.heroS}>지금 쓸 수 있어요</Text>
          <View style={{ flexDirection: 'row', gap: 24, marginTop: 6 }}>
            <View><View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Icon name="heart" size={22} color="#fff" fill="#fff" /><Text style={styles.heroT}>{q.likesLeft}</Text></View><Text style={styles.heroS}>무료 {q.freeLikes} + 충전 {q.hearts}</Text></View>
            <View><View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Icon name="dice" size={22} color="#fff" /><Text style={styles.heroT}>{q.randomLeft}</Text></View><Text style={styles.heroS}>무료 {q.freeRandom} + 충전 {q.tickets}</Text></View>
          </View>
        </LinearGradient>
        <Text style={styles.note}>매일 무료로 하트 {pricing.free.likes}개 · 랜덤 연결 {pricing.free.random}회를 드려요. 다 쓰면 충전한 만큼 더 쓸 수 있고, 충전분은 기한 없이 남아요.</Text>
        {section('hearts')}
        {section('random')}
        <Text style={styles.note}>· 프로토타입 — 실제 결제는 되지 않아요. 가격은 예시예요.{'\n'}· 본 개발 : 앱스토어 · 구글 플레이 인앱 결제 · 7일 이내 미사용분 환불</Text>
      </ScrollView>

      <Sheet visible={!!pay} onClose={() => setPay(null)} title="충전하기">
        {pay && (
          <>
            <View style={styles.payBox}>
              <View style={styles.payRow}><Text style={styles.sub}>상품</Text><Text style={styles.payV}>{PACK_KIND[pay.kind].name} {pay.amount}{PACK_KIND[pay.kind].unit}</Text></View>
              <View style={styles.payRow}><Text style={styles.sub}>결제 금액</Text><Text style={[styles.payV, { color: color.primary }]}>{won(pay.price)}</Text></View>
              <View style={styles.payRow}><Text style={styles.sub}>결제 수단</Text><Text style={styles.payV}>앱스토어 · 구글 플레이 (예시)</Text></View>
            </View>
            <Text style={[styles.note, { marginVertical: 12 }]}>프로토타입이라 결제 없이 바로 충전돼요.</Text>
            <Button title="결제하기 (예시)" onPress={() => { data.buyPack(me, pay.id); toast(`${PACK_KIND[pay.kind].name} ${pay.amount}${PACK_KIND[pay.kind].unit}를 충전했어요`); setPay(null); }} />
          </>
        )}
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: radius.l, padding: 20, ...shadow },
  heroS: { color: 'rgba(255,255,255,.9)', fontSize: 13 },
  heroT: { color: '#fff', fontSize: 28, fontWeight: '800' },
  h: { fontSize: 17, fontWeight: '800', color: color.text },
  sub: { fontSize: 13, color: color.textSub, fontWeight: '400' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  pack: { width: '48%', backgroundColor: color.surface, borderRadius: radius.l, borderWidth: 1, borderColor: color.line, padding: 16, gap: 2, alignItems: 'center' },
  tag: { position: 'absolute', top: 8, right: 8, fontSize: 10, fontWeight: '800', color: '#fff', backgroundColor: color.primary, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, overflow: 'hidden' },
  amt: { fontSize: 24, fontWeight: '800', color: color.text, marginTop: 6 },
  unit: { fontSize: 14, fontWeight: '600', color: color.textSub },
  price: { fontSize: 16, fontWeight: '800', color: color.primary },
  per: { fontSize: 11, color: color.textMuted },
  note: { fontSize: 12, color: color.textMuted, lineHeight: 18 },
  payBox: { borderRadius: radius.m, backgroundColor: color.surface2, padding: 14, gap: 10 },
  payRow: { flexDirection: 'row', justifyContent: 'space-between' },
  payV: { fontSize: 14, fontWeight: '700', color: color.text },
});
