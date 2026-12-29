/** 내 정보 — 내 프로필 · 충전 · 좋아요 · 수정 · 알림 설정 · 차단 목록 · 고객센터(공지 · 자주 묻는 질문 · 1:1 상담) · 로그아웃 · 탈퇴 */
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AUTH_PROVIDERS, INTEREST_MAP, LOOKING_FOR, passwordProblem } from '@shared/constants';
import { DEMO_ACCOUNTS } from '@shared/mocks';
import { useMyInquiries, useNotices } from '@/lib/support';
import { useData, useMember } from '@/stores/useDataStore';
import { useSession } from '@/stores/useSessionStore';
import { Screen } from '@/components/common/Screen';
import { TempNotice } from '@/components/common/TempNotice';
import { Avatar } from '@/components/ui/GradientPhoto';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Sheet } from '@/components/ui/Sheet';
import { useToast } from '@/components/ui/Toast';
import { color, radius } from '@/theme';
import type { RootParams, TabParams } from '@/navigation/types';
import { Icon } from '@/components/ui/Icon';

type Props = CompositeScreenProps<BottomTabScreenProps<TabParams, 'My'>, NativeStackScreenProps<RootParams>>;

export default function MyScreen({ navigation }: Props) {
  const { memberId: me, setMember } = useSession();
  const self = useMember(me);
  const data = useData();
  const toast = useToast((s) => s.show);
  const [withdraw, setWithdraw] = useState(false);
  const notices = useNotices();
  const myQs = useMyInquiries(me ?? '');
  const [pwForm, setPwForm] = useState<null | { cur: string; next: string; next2: string; err: string }>(null);
  if (!me || !self) return null;
  const n = data.notify[me] ?? { message: true, match: true, preview: true };
  const blocked = (data.blocks[me] ?? []).map((id) => data.members.find((m) => m.id === id)).filter(Boolean);
  const auth = data.authOf(me);
  const loginId = auth.loginId ?? DEMO_ACCOUNTS.find((a) => a.memberId === me)?.loginId;
  const changePw = () => {
    if (!pwForm || !auth.loginId) return;
    if (!data.checkPassword(auth.loginId, pwForm.cur)) return setPwForm({ ...pwForm, err: '지금 비밀번호가 맞지 않아요' });
    const bad = passwordProblem(pwForm.next) ?? (pwForm.next !== pwForm.next2 ? '새 비밀번호 두 칸이 달라요' : pwForm.next === pwForm.cur ? '지금과 다른 비밀번호로 정해 주세요' : null);
    if (bad) return setPwForm({ ...pwForm, err: bad });
    data.setPassword(auth.loginId, pwForm.next);
    setPwForm(null);
    toast('비밀번호를 바꿨어요. 다음 로그인부터 새 비밀번호를 써 주세요.');
  };
  const newNotices = notices.filter((x) => !(data.noticeRead[me] ?? []).includes(x.id)).length;
  const waiting = myQs.filter((x) => x.status === 'WAIT').length;

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }}>
        <Text style={styles.title}>내 정보</Text>
        <View style={styles.card}>
          <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
            <Avatar photo={self.photos[0]} size={68} />
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{self.nickname} <Text style={{ fontSize: 15, fontWeight: '500', color: color.textSub }}>{self.age} · {self.region}</Text></Text>
              <Text style={styles.sub}>{auth.provider === 'ID' ? `로그인 ${loginId ?? ''}` : `${AUTH_PROVIDERS[auth.provider].name} 간편 로그인`} · 사진 {self.photos.length}장</Text>
            </View>
          </View>
          {self.lookingFor && <Text style={{ color: color.primary, fontWeight: '700', fontSize: 13 }}>{LOOKING_FOR[self.lookingFor].label}{self.mbti ? ` · ${self.mbti}` : ''}{self.heightCm ? ` · ${self.heightCm}cm` : ''}</Text>}
          <Text style={styles.intro} numberOfLines={3}>{self.intro}</Text>
          <View style={styles.chips}>{self.interests.map((i) => <Chip key={i} small label={INTEREST_MAP[i]?.label ?? i} />)}</View>
          <Button title="프로필 수정" kind="outline" small onPress={() => navigation.navigate('EditProfile')} />
        </View>

        {(() => {
          const sc = data.scoreOf(me);
          return (
            <View style={[styles.card, { flexDirection: 'row', alignItems: 'center' }]}>
              <Icon name={sc.inReview ? 'hourglass' : 'star'} size={24} color={color.warning} fill={sc.inReview ? undefined : color.warning} />
              <View style={{ flex: 1 }}>
                <Text style={styles.h}>{sc.inReview ? '첫인상 평가 중' : sc.score !== undefined ? `내 첫인상 점수 ${sc.score.toFixed(1)} / 5` : '첫인상 평가 전'}</Text>
                <Text style={styles.sub}>{sc.inReview ? `받은 평가 ${sc.count}개 · 끝나면 비슷한 점수끼리 매칭돼요` : sc.score !== undefined ? `이성 ${sc.count}명의 평가 평균 · 나에게만 보여요` : '사진 3장 · 자기소개를 채우면 평가가 시작돼요'}</Text>
              </View>
            </View>
          );
        })()}

        <Pressable style={[styles.card, { flexDirection: 'row', alignItems: 'center', borderColor: color.primary, backgroundColor: '#FFF7F5' }]} onPress={() => navigation.navigate('Shop')} accessibilityRole="button" accessibilityLabel="충전">
          <Icon name="heart" size={26} color={color.primary} fill={color.primary} />
          <View style={{ flex: 1 }}>
            <Text style={styles.h}>하트 {data.quota(me).likesLeft} · 랜덤 {data.quota(me).randomLeft}</Text>
            <Text style={styles.sub}>충전 하트 {data.quota(me).hearts}개 · 랜덤 {data.quota(me).tickets}회 남음</Text>
          </View>
          <Text style={{ color: color.primary, fontWeight: '800' }}>충전 ›</Text>
        </Pressable>

        <Pressable style={[styles.card, { flexDirection: 'row', alignItems: 'center' }]} onPress={() => navigation.navigate('Likes')} accessibilityRole="button" accessibilityLabel="좋아요">
          <Icon name="mail" size={24} color={color.text} />
          <View style={{ flex: 1 }}><Text style={styles.h}>좋아요</Text><Text style={styles.sub}>받은 {data.incoming(me).length} · 보낸 {data.outgoing(me).length} (OK 기다리는 중)</Text></View>
          <Text style={{ color: color.textMuted }}>›</Text>
        </Pressable>

        <View style={styles.card}>
          <Text style={styles.h}>알림</Text>
          {([['message', '새 메시지'], ['match', '매칭 · 랜덤 연결'], ['preview', '알림에 메시지 내용 보이기']] as const).map(([k, label]) => (
            <View key={k} style={styles.row}>
              <Text style={styles.rowText}>{label}</Text>
              <Switch value={n[k]} onValueChange={(v) => data.setNotify(me, k, v)} trackColor={{ true: color.primary, false: color.lineStrong }} accessibilityLabel={label} />
            </View>
          ))}
        </View>

        <View style={styles.card}>
          <Text style={styles.h}>차단한 사람 {blocked.length}명</Text>
          {blocked.length === 0 ? <Text style={styles.sub}>없어요</Text> : blocked.map((b) => (
            <View key={b!.id} style={styles.row}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Avatar photo={b!.photos[0]} size={32} /><Text style={styles.rowText}>{b!.nickname}</Text></View>
              <Pressable onPress={() => { data.unblock(me, b!.id); toast('차단을 풀었어요.'); }}><Text style={{ color: color.textSub }}>해제</Text></Pressable>
            </View>
          ))}
        </View>

        <View style={styles.card}>
          <Text style={styles.h}>계정</Text>
          <View style={styles.row}><Text style={styles.rowText}>로그인 방식</Text><Text style={styles.sub}>{auth.provider === 'ID' ? `아이디 · ${loginId ?? ''}` : `${AUTH_PROVIDERS[auth.provider].name} 간편 로그인`}</Text></View>
          {auth.provider === 'ID' && auth.loginId ? (
            <Pressable style={styles.row} onPress={() => setPwForm({ cur: '', next: '', next2: '', err: '' })} accessibilityRole="button" accessibilityLabel="비밀번호 변경">
              <Text style={styles.rowText}>비밀번호 변경</Text><Text style={styles.sub}>›</Text>
            </Pressable>
          ) : (
            <View style={styles.row}><Text style={styles.rowText}>비밀번호</Text><Text style={styles.sub}>간편 로그인은 비밀번호가 없어요</Text></View>
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.h}>고객센터</Text>
          {([
            ['megaphone', '공지사항', `새 공지 ${newNotices}개`, () => navigation.navigate('Notice')],
            ['help', '자주 묻는 질문', '하트 · 매칭 · 결제', () => navigation.navigate('Support', { tab: 'faq' })],
            ['headset', '1:1 상담', waiting ? `답변 대기 ${waiting}건` : '평일 10:00 ~ 18:00', () => navigation.navigate('Support', { tab: 'ask' })],
            ['file', '이용약관 · 개인정보 처리방침', '', () => toast('약관 화면 예시예요 (본 개발에서 연결)')],
          ] as const).map(([icon, label, sub, go]) => (
            <Pressable key={label} style={styles.row} onPress={go} accessibilityRole="button" accessibilityLabel={label}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Icon name={icon} size={18} color={color.textSub} /><Text style={styles.rowText}>{label}</Text></View>
              <Text style={styles.sub}>{sub} ›</Text>
            </Pressable>
          ))}
          <View style={styles.row}><Text style={styles.rowText}>앱 버전</Text><Text style={styles.sub}>0.1.0 (프로토타입)</Text></View>
        </View>

        <TempNotice text="프로토타입 — 서버 없이 이 기기(브라우저)에만 저장돼요" />
        <View style={{ gap: 8 }}>
          <Button title="로그아웃" kind="outline" onPress={() => setMember(null)} />
          <Button title="예시 데이터 처음으로" kind="ghost" small onPress={() => { data.reset(); toast('예시 데이터를 처음 상태로 되돌렸어요.'); }} />
          <Pressable onPress={() => setWithdraw(true)}><Text style={{ textAlign: 'center', color: color.textMuted, fontSize: 13, marginTop: 6 }}>회원 탈퇴</Text></Pressable>
        </View>
      </ScrollView>

      <Sheet visible={!!pwForm} onClose={() => setPwForm(null)} title="비밀번호 변경">
        {pwForm && (
          <View style={{ gap: 10 }}>
            <TextInput style={styles.input} placeholder="지금 비밀번호" placeholderTextColor={color.textMuted} secureTextEntry value={pwForm.cur} onChangeText={(t) => setPwForm({ ...pwForm, cur: t, err: '' })} accessibilityLabel="지금 비밀번호" />
            <TextInput style={styles.input} placeholder="새 비밀번호 (8~20자 · 영문 + 숫자)" placeholderTextColor={color.textMuted} secureTextEntry value={pwForm.next} onChangeText={(t) => setPwForm({ ...pwForm, next: t, err: '' })} accessibilityLabel="새 비밀번호" />
            <TextInput style={styles.input} placeholder="새 비밀번호 확인" placeholderTextColor={color.textMuted} secureTextEntry value={pwForm.next2} onChangeText={(t) => setPwForm({ ...pwForm, next2: t, err: '' })} accessibilityLabel="새 비밀번호 확인" />
            {!!pwForm.err && <Text style={{ color: color.danger, fontSize: 13 }} accessibilityRole="alert">{pwForm.err}</Text>}
            <Button title="비밀번호 바꾸기" onPress={changePw} />
          </View>
        )}
      </Sheet>

      <Sheet visible={withdraw} onClose={() => setWithdraw(false)} title="정말 탈퇴할까요?">
        <Text style={{ color: color.textSub, lineHeight: 21, marginBottom: 16 }}>프로필 · 사진 · 대화가 모두 지워지고 30일 동안 다시 가입할 수 없어요.{'\n'}(프로토타입이라 실제로 지우지는 않아요)</Text>
        <Button title="탈퇴하기" kind="danger" onPress={() => { setWithdraw(false); toast('탈퇴 흐름 예시예요.'); }} />
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 26, fontWeight: '800', color: color.text },
  card: { backgroundColor: color.surface, borderRadius: radius.l, padding: 18, gap: 12, borderWidth: 1, borderColor: color.line },
  name: { fontSize: 20, fontWeight: '800', color: color.text },
  sub: { fontSize: 13, color: color.textSub },
  intro: { fontSize: 14, color: color.text, lineHeight: 20 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  h: { fontSize: 16, fontWeight: '700', color: color.text },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 4 },
  rowText: { fontSize: 15, color: color.text },
  input: { height: 50, borderRadius: radius.m, borderWidth: 1, borderColor: color.lineStrong, backgroundColor: color.surface, paddingHorizontal: 14, fontSize: 15, color: color.text },
});
