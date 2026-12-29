/**
 * 로그인 · 가입 시작 — 카카오 · 네이버 · 구글(예시 동의 창) 또는 아이디.
 * 소셜: 이 기기에 그 계정으로 가입한 적 있으면 바로 로그인, 없으면 가입(Onboarding)으로.
 * 임시 계정 user1 · user2 (pw 1234) 는 그대로 쓸 수 있다. 실제 OAuth 는 본 개발에서 연결.
 */
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AUTH_PROVIDERS, SERVICE_NAME, passwordProblem, type AuthProvider } from '@shared/constants';
import { useSession } from '@/stores/useSessionStore';
import { initialLoginFromUrl } from '@/lib/storage';
import { useData } from '@/stores/useDataStore';
import { Button } from '@/components/ui/Button';
import { Sheet } from '@/components/ui/Sheet';
import { useToast } from '@/components/ui/Toast';
import { color, grad, radius } from '@/theme';
import type { RootParams } from '@/navigation/types';
import { Icon } from '@/components/ui/Icon';

export default function LoginScreen({ navigation }: NativeStackScreenProps<RootParams, 'Login'>) {
  const setMember = useSession((s) => s.setMember);
  const [id, setId] = useState(() => initialLoginFromUrl() ?? '');
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [social, setSocial] = useState<Exclude<AuthProvider, 'ID'> | null>(null);
  const findAccount = useData((s) => s.findAccount);
  const checkPassword = useData((s) => s.checkPassword);
  const hasIdAccount = useData((s) => s.hasIdAccount);
  const setPassword = useData((s) => s.setPassword);
  // 비밀번호 찾기 — 아이디 → 휴대폰 인증(예시) → 새 비밀번호
  const [find, setFind] = useState<null | { step: 0 | 1; id: string; phoneOk: boolean; pw: string; pw2: string; err: string }>(null);
  const openFind = () => setFind({ step: 0, id: id.trim(), phoneOk: false, pw: '', pw2: '', err: '' });
  const findNext = () => {
    if (!find) return;
    if (find.step === 0) {
      if (!hasIdAccount(find.id)) return setFind({ ...find, err: '가입된 아이디가 없어요. 간편 로그인으로 가입했다면 그 버튼으로 로그인해 주세요.' });
      if (!find.phoneOk) return setFind({ ...find, err: '가입할 때 쓴 휴대폰으로 본인 인증을 해 주세요.' });
      return setFind({ ...find, step: 1, err: '' });
    }
    const bad = passwordProblem(find.pw) ?? (find.pw !== find.pw2 ? '두 비밀번호가 달라요' : null);
    if (bad) return setFind({ ...find, err: bad });
    setPassword(find.id, find.pw);
    setId(find.id); setPw(''); setErr(''); setFind(null);
    toast('비밀번호를 바꿨어요. 새 비밀번호로 로그인해 주세요.');
  };
  const toast = useToast((s) => s.show);

  const continueSocial = (p: Exclude<AuthProvider, 'ID'>) => {
    setSocial(null);
    const m = findAccount(p, p);
    if (m) return setMember(m);
    // 가입한 적 없는 계정 → 회원가입으로 자동 이동
    toast(`가입된 ${AUTH_PROVIDERS[p].name} 계정이 없어 회원가입으로 이동해요.`);
    navigation.navigate('Onboarding', { provider: p });
  };

  const submit = (loginId = id, password = pw) => {
    const m = checkPassword(loginId, password);
    if (!m) return setErr('아이디 또는 비밀번호가 맞지 않아요.');
    setErr('');
    setMember(m);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: color.bg }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.wrap}>
        <LinearGradient colors={grad} style={styles.logo}><Icon name="heart" size={34} color="#fff" fill="#fff" /></LinearGradient>
        <Text style={styles.title}>{SERVICE_NAME}</Text>
        <Text style={styles.sub}>관심사가 통하는 사람을{'\n'}가까이에서, 또는 우연히 만나요</Text>

        <View style={{ gap: 10, width: '100%', marginTop: 32 }}>
          <TextInput style={styles.input} placeholder="아이디" placeholderTextColor={color.textMuted} value={id} onChangeText={setId} autoCapitalize="none" accessibilityLabel="아이디" />
          <TextInput style={styles.input} placeholder="비밀번호" placeholderTextColor={color.textMuted} value={pw} onChangeText={setPw} secureTextEntry onSubmitEditing={() => submit()} accessibilityLabel="비밀번호" />
          {!!err && <Text style={styles.err} accessibilityRole="alert">{err}</Text>}
          <Button title="로그인" onPress={() => submit()} />
          <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center' }}>
            <Pressable onPress={openFind} accessibilityRole="button" accessibilityLabel="비밀번호 찾기" style={{ padding: 6 }}>
              <Text style={{ color: color.textSub }}>비밀번호 찾기</Text>
            </Pressable>
            <Text style={{ color: color.lineStrong }}>|</Text>
            <Pressable onPress={() => navigation.navigate('Onboarding', { provider: 'ID' })} accessibilityRole="button" style={{ padding: 6 }}>
              <Text style={{ color: color.textSub }}>처음이에요 · <Text style={{ color: color.primary, fontWeight: '800' }}>회원가입</Text></Text>
            </Pressable>
          </View>
        </View>

        {/* 간편 로그인 · 가입 — 처음이면 가입으로, 가입한 적 있으면 바로 로그인 */}
        <View style={styles.or}><View style={styles.orLine} /><Text style={styles.orText}>간편 로그인 · 가입</Text><View style={styles.orLine} /></View>
        {/* 2개씩 2줄 — 누르기 쉽게 크게 */}
        <View style={styles.socialGrid}>
          {(['KAKAO', 'NAVER', 'GOOGLE', 'APPLE'] as const).map((p) => {
            const a = AUTH_PROVIDERS[p];
            return (
              <Pressable key={p} onPress={() => setSocial(p)} style={[styles.social, styles.socialCell, { backgroundColor: a.bg }, p === 'GOOGLE' && { borderWidth: 1, borderColor: color.lineStrong }]} accessibilityRole="button" accessibilityLabel={`${a.name}로 로그인 · 가입`}>
                {p === 'KAKAO' ? <Icon name="chat" size={18} color={a.fg} fill={a.fg} /> : <Text style={[styles.socialMark, { color: a.fg }]}>{SOCIAL_MARK[p]}</Text>}
                <Text style={[styles.socialText, { color: a.fg }]}>{a.name}</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.hint}>
          <Text style={styles.hintTitle}>프로토타입 임시 계정 (pw 1234)</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
            {['user1', 'user2'].map((u) => (
              <Pressable key={u} onPress={() => submit(u, '1234')} style={styles.quick} accessibilityRole="button" accessibilityLabel={`${u} 로 로그인`}>
                <Text style={{ fontWeight: '700', color: color.warning }}>{u} 로 시작</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </KeyboardAvoidingView>

      {/* 소셜 동의 창 (예시) — 실제로는 각 회사 로그인 화면이 열린다 */}
      <Sheet visible={!!social} onClose={() => setSocial(null)} title={social ? `${AUTH_PROVIDERS[social].name} 계정으로 계속` : ''}>
        {social && (
          <View style={{ gap: 12 }}>
            <View style={styles.consent}>
              <Text style={styles.consentT}>{SERVICE_NAME} 에 아래 정보를 제공해요</Text>
              {['성별 · 연령대 (본인 확인용)', '이메일 (선택)', '실명은 받지 않아요 — 앱에서는 닉네임만 써요'].map((x) => <Text key={x} style={styles.consentI}>✓  {x}</Text>)}
            </View>
            <Text style={{ fontSize: 12, color: color.textMuted }}>프로토타입 — 실제 계정에 연결하지 않아요. 이 기기에 처음이면 가입으로 넘어가요.</Text>
            <Pressable onPress={() => continueSocial(social)} style={[styles.social, { backgroundColor: AUTH_PROVIDERS[social].bg }, social === 'GOOGLE' && { borderWidth: 1, borderColor: color.lineStrong }]} accessibilityRole="button" accessibilityLabel="동의하고 계속">
              <Text style={[styles.socialText, { color: AUTH_PROVIDERS[social].fg }]}>동의하고 계속하기</Text>
            </Pressable>
          </View>
        )}
      </Sheet>
      {/* 비밀번호 찾기 (예시) — 본 개발: 휴대폰 본인 인증 후 서버에서 재설정 */}
      <Sheet visible={!!find} onClose={() => setFind(null)} title={find?.step === 1 ? '새 비밀번호 정하기' : '비밀번호 찾기'}>
        {find && (
          <View style={{ gap: 10 }}>
            {find.step === 0 ? (
              <>
                <Text style={styles.sheetP}>아이디로 가입한 계정만 찾을 수 있어요. 간편 로그인(카카오 · 네이버 · 구글 · 애플)은 비밀번호가 없어요.</Text>
                <TextInput style={styles.input} placeholder="아이디" placeholderTextColor={color.textMuted} value={find.id} onChangeText={(t) => setFind({ ...find, id: t, err: '' })} autoCapitalize="none" accessibilityLabel="찾을 아이디" />
                <Pressable onPress={() => setFind({ ...find, phoneOk: true, err: '' })} style={[styles.verify, find.phoneOk && styles.verifyOk]} accessibilityRole="button" accessibilityLabel="휴대폰 본인 인증">
                  <Text style={{ fontWeight: '700', color: find.phoneOk ? color.success : color.text }}>{find.phoneOk ? '✓ 휴대폰 인증 완료 (예시)' : '휴대폰 본인 인증하기 (예시)'}</Text>
                </Pressable>
              </>
            ) : (
              <>
                <Text style={styles.sheetP}>「{find.id}」 의 새 비밀번호 — 8~20자, 영문과 숫자를 함께</Text>
                <TextInput style={styles.input} placeholder="새 비밀번호" placeholderTextColor={color.textMuted} value={find.pw} onChangeText={(t) => setFind({ ...find, pw: t, err: '' })} secureTextEntry accessibilityLabel="새 비밀번호" />
                <TextInput style={styles.input} placeholder="새 비밀번호 확인" placeholderTextColor={color.textMuted} value={find.pw2} onChangeText={(t) => setFind({ ...find, pw2: t, err: '' })} secureTextEntry accessibilityLabel="새 비밀번호 확인" />
              </>
            )}
            {!!find.err && <Text style={styles.err} accessibilityRole="alert">{find.err}</Text>}
            <Button title={find.step === 0 ? '다음' : '비밀번호 바꾸기'} onPress={findNext} />
          </View>
        )}
      </Sheet>
    </SafeAreaView>
  );
}

const SOCIAL_MARK: Record<Exclude<AuthProvider, 'ID'>, string> = { KAKAO: 'K', NAVER: 'N', GOOGLE: 'G', APPLE: '' };

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28 },
  social: { height: 46, borderRadius: radius.m, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  socialText: { fontSize: 15, fontWeight: '700' },
  socialGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, width: '100%' },
  socialCell: { width: '48%', flexGrow: 1, height: 52 },
  socialMark: { fontSize: 17, fontWeight: '900' },
  sheetP: { fontSize: 13, color: color.textSub, lineHeight: 19 },
  verify: { height: 50, borderRadius: radius.m, borderWidth: 1, borderColor: color.lineStrong, alignItems: 'center', justifyContent: 'center', backgroundColor: color.surface },
  verifyOk: { borderColor: color.success, backgroundColor: '#EEF9F3' },
  or: { flexDirection: 'row', alignItems: 'center', gap: 10, width: '100%', marginTop: 22, marginBottom: 12 },
  orLine: { flex: 1, height: 1, backgroundColor: color.line },
  orText: { fontSize: 12, color: color.textMuted },
  consent: { backgroundColor: color.surface2, borderRadius: radius.m, padding: 14, gap: 6 },
  consentT: { fontSize: 14, fontWeight: '700', color: color.text, marginBottom: 2 },
  consentI: { fontSize: 13, color: color.textSub },
  logo: { width: 72, height: 72, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  logoText: { color: '#fff', fontSize: 36, fontWeight: '800' },
  title: { fontSize: 30, fontWeight: '800', color: color.text, marginTop: 16 },
  sub: { fontSize: 15, color: color.textSub, textAlign: 'center', marginTop: 8, lineHeight: 22 },
  input: { height: 52, borderRadius: radius.m, borderWidth: 1, borderColor: color.lineStrong, backgroundColor: color.surface, paddingHorizontal: 16, fontSize: 16, color: color.text },
  err: { color: color.danger, fontSize: 13 },
  hint: { marginTop: 20, width: '100%', backgroundColor: color.warningSoft, borderRadius: radius.m, padding: 14 },
  hintTitle: { color: color.warning, fontSize: 12, fontWeight: '600' },
  quick: { flex: 1, height: 38, borderRadius: radius.pill, borderWidth: 1, borderColor: '#F0D3A8', alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },
});
