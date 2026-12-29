/**
 * 회원가입 (간단하게) — (아이디 가입이면 계정) → 약관 · 본인 인증 → 기본 정보(닉네임 · 성별 · 생년월일) → 완료.
 * 완료하면 이 기기에 계정 · 회원을 만들고 바로 로그인한다 (예시 — 서버 저장 없음).
 * 자기소개 · 사진 · 관심사는 가입 뒤에 — 로그인하면 「자기소개를 써 주세요」 안내가 뜨고, 쓰기 전엔 매칭이 잠긴다.
 */
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AUTH_PROVIDERS, INTRO_MIN, passwordProblem } from '@shared/constants';
import { useData } from '@/stores/useDataStore';
import { useSession } from '@/stores/useSessionStore';
import { DEMO_ACCOUNTS } from '@shared/mocks';
import { normalizePhone } from '@shared/safety';
import { Screen } from '@/components/common/Screen';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { useToast } from '@/components/ui/Toast';
import { color, radius } from '@/theme';
import type { RootParams } from '@/navigation/types';
import { Icon } from '@/components/ui/Icon';


const TERMS = ['[필수] 만 19세 이상이에요', '[필수] 서비스 이용약관', '[필수] 개인정보 수집 · 이용', '[필수] 위치기반 서비스 이용약관', '[선택] 이벤트 · 혜택 알림'];

export default function OnboardingScreen({ navigation, route }: NativeStackScreenProps<RootParams, 'Onboarding'>) {
  const provider = route.params?.provider ?? 'ID';
  const STEPS = [...(provider === 'ID' ? ['계정'] : []), '약관 · 인증', '기본 정보', '완료'];
  const toast = useToast((s) => s.show);
  const signup = useData((s) => s.signup);
  const accounts = useData((s) => s.accounts);
  const members = useData((s) => s.members);
  const setMember = useSession((s) => s.setMember);
  const setJustSignedUp = useSession((s) => s.setJustSignedUp);
  const [step, setStep] = useState(0);
  const [loginId, setLoginId] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [agree, setAgree] = useState<boolean[]>(TERMS.map(() => false));
  const [phoneOk, setPhoneOk] = useState(false);
  const [phone, setPhone] = useState('');
  const [phoneErr, setPhoneErr] = useState('');
  const phoneCheck = useData((s) => s.phoneCheck);
  const digits = normalizePhone(phone);
  // 본인 인증 (예시) — 번호를 확인해 영구 정지된 번호 · 이미 가입한 번호면 막는다. 본 개발: PASS 인증 결과 + 서버 확인
  const verifyPhone = () => {
    if (!digits) return setPhoneErr('휴대폰 번호를 확인해 주세요 (010 으로 시작하는 10~11자리).');
    const r = phoneCheck(digits);
    if (r === 'BANNED') return setPhoneErr('운영 정책 위반으로 영구 정지된 번호예요. 이 번호로는 다시 가입할 수 없어요.');
    if (r === 'USED') return setPhoneErr('이미 가입한 번호예요. 한 번호로 한 계정만 만들 수 있어요 — 로그인해 주세요.');
    setPhoneErr('');
    setPhoneOk(true);
    toast('본인 인증을 마쳤어요 (예시).');
  };
  const [nick, setNick] = useState('');
  const [gender, setGender] = useState<'F' | 'M' | null>(null);
  const [birth, setBirth] = useState('');

  const age = birth.length === 8 ? 2026 - Number(birth.slice(0, 4)) - (Number(birth.slice(4)) > 1224 ? 1 : 0) : null;
  const tooYoung = age !== null && age < 19;
  const idTaken = DEMO_ACCOUNTS.some((a) => a.loginId === loginId.trim()) || accounts.some((a) => a.provider === 'ID' && a.key === loginId.trim());
  const idOk = /^[a-z0-9_]{4,16}$/.test(loginId.trim()) && !idTaken;
  const nickTaken = members.some((m) => m.nickname === nick.trim());
  const name = STEPS[step];
  const canNext: Record<string, boolean> = {
    계정: idOk && !passwordProblem(pw) && pw === pw2,
    '약관 · 인증': agree.slice(0, 4).every(Boolean) && phoneOk,
    '기본 정보': nick.trim().length >= 2 && !nickTaken && !!gender && age !== null && !tooYoung,
    완료: true,
  };


  const next = () => {
    if (step < STEPS.length - 1) return setStep(step + 1);
    const id = signup({ provider, loginId: provider === 'ID' ? loginId.trim() : undefined, password: provider === 'ID' ? pw : undefined, nickname: nick, gender: gender!, age: age!, photoCount: 0, intro: '', interests: [], phoneVerified: phoneOk, phone: digits ?? undefined });
    toast(`${nick.trim()} 님, 가입을 환영해요. 이제 프로필을 채워 볼까요?`);
    setJustSignedUp(true);
    setMember(id);
  };

  return (
    <Screen title={provider === 'ID' ? '회원가입' : `${AUTH_PROVIDERS[provider].name}로 가입`} onBack={() => (step === 0 ? navigation.goBack() : setStep(step - 1))} edges={['top', 'bottom']}>
      <View style={styles.progress}>
        {STEPS.map((s, i) => <View key={s} style={[styles.bar, i <= step && { backgroundColor: color.primary }]} />)}
      </View>
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <Text style={styles.step}>{step + 1} / {STEPS.length} · {STEPS[step]}</Text>

        {name === '계정' && (
          <>
            <Text style={styles.h}>로그인에 쓸 아이디를 만들어요</Text>
            <TextInput style={styles.input} placeholder="아이디 (영문 소문자 · 숫자 4~16자)" placeholderTextColor={color.textMuted} value={loginId} onChangeText={(t) => setLoginId(t.toLowerCase())} autoCapitalize="none" accessibilityLabel="아이디" />
            {!!loginId && !idOk && <Text style={styles.bad}>{idTaken ? '이미 쓰는 아이디예요.' : '영문 소문자 · 숫자 · _ 4~16자로 써 주세요.'}</Text>}
            <TextInput style={styles.input} placeholder="비밀번호 (8~20자 · 영문 + 숫자)" placeholderTextColor={color.textMuted} value={pw} onChangeText={setPw} secureTextEntry accessibilityLabel="비밀번호" />
            <TextInput style={styles.input} placeholder="비밀번호 확인" placeholderTextColor={color.textMuted} value={pw2} onChangeText={setPw2} secureTextEntry accessibilityLabel="비밀번호 확인" />
            {!!pw && passwordProblem(pw) && <Text style={styles.bad}>비밀번호: {passwordProblem(pw)}</Text>}
            {!!pw2 && pw !== pw2 && <Text style={styles.bad}>비밀번호가 서로 달라요.</Text>}
            <Text style={styles.p}>카카오 · 네이버 · 구글 · 애플로 가입하면 아이디 · 비밀번호 없이 시작할 수 있어요.</Text>
          </>
        )}

        {name === '약관 · 인증' && (
          <>
            <Text style={styles.h}>약관에 동의하고 본인 인증을 해 주세요</Text>
            {provider !== 'ID' && <Text style={styles.linked}>✓ {AUTH_PROVIDERS[provider].name} 계정이 연결됐어요</Text>}
            <Pressable onPress={() => setAgree(agree.every(Boolean) ? TERMS.map(() => false) : TERMS.map(() => true))} style={styles.agreeAll} accessibilityRole="checkbox" accessibilityState={{ checked: agree.every(Boolean) }}>
              <Text style={[styles.box, agree.every(Boolean) && styles.boxOn]}>{agree.every(Boolean) ? '✓' : ''}</Text><Text style={{ fontWeight: '800', fontSize: 16, color: color.text }}>모두 동의해요</Text>
            </Pressable>
            {TERMS.map((t, i) => (
              <Pressable key={t} onPress={() => setAgree(agree.map((v, j) => (j === i ? !v : v)))} style={styles.agree} accessibilityRole="checkbox" accessibilityState={{ checked: agree[i] }}>
                <Text style={[styles.box, agree[i] && styles.boxOn]}>{agree[i] ? '✓' : ''}</Text><Text style={{ color: color.text, flex: 1 }}>{t}</Text>
              </Pressable>
            ))}
            <TextInput style={styles.input} value={phone} onChangeText={(v) => { setPhone(v); setPhoneOk(false); setPhoneErr(''); }} placeholder="휴대폰 번호 (010-1234-5678)" placeholderTextColor={color.textMuted} keyboardType="phone-pad" maxLength={13} editable={!phoneOk} accessibilityLabel="휴대폰 번호" />
            <Button title={phoneOk ? '휴대폰 본인 인증 완료' : '휴대폰 본인 인증하기 (예시)'} kind={phoneOk ? 'outline' : 'primary'} onPress={verifyPhone} disabled={phoneOk || !phone.trim()} />
            {!!phoneErr && <Text style={styles.bad} accessibilityRole="alert">{phoneErr}</Text>}
            <Text style={styles.p}>본인 인증으로 만 19세 이상 · 한 사람 한 계정만 가입할 수 있어요. (본 개발: PASS · 통신사 인증)</Text>
          </>
        )}

        {name === '기본 정보' && (
          <>
            <Text style={styles.h}>기본 정보를 알려 주세요</Text>
            <TextInput style={styles.input} placeholder="닉네임 (2~10자)" placeholderTextColor={color.textMuted} value={nick} onChangeText={setNick} maxLength={10} accessibilityLabel="닉네임" />
            {nickTaken ? <Text style={styles.bad}>이미 쓰는 닉네임이에요.</Text> : <Text style={styles.p}>실명은 보이지 않아요. 다른 회원에게는 이 <Text style={{ fontWeight: '800' }}>닉네임</Text>으로만 보여요.</Text>}
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {(['F', 'M'] as const).map((g) => <View key={g} style={{ flex: 1 }}><Chip label={g === 'F' ? '여성' : '남성'} on={gender === g} onPress={() => setGender(g)} /></View>)}
            </View>
            <TextInput style={styles.input} placeholder="생년월일 8자리 (예: 19980312)" placeholderTextColor={color.textMuted} value={birth} onChangeText={(t) => setBirth(t.replace(/\D/g, '').slice(0, 8))} keyboardType="number-pad" />
            {tooYoung && <Text style={{ color: color.danger }}>만 19세 미만은 가입할 수 없어요.</Text>}
            <Text style={styles.p}>나이는 상대에게 숫자로만 보이고 생년월일은 공개되지 않아요.</Text>
          </>
        )}



        {name === '완료' && (
          <View style={{ alignItems: 'center', paddingTop: 40, gap: 10 }}>
            <Icon name="check" size={56} color={color.success} strokeWidth={2} />
            <Text style={styles.h}>{nick || '회원'} 님, 준비됐어요!</Text>
            <Text style={[styles.p, { textAlign: 'center' }]}>다음은 <Text style={{ fontWeight: '800', color: color.primary }}>프로필 사진 · 자기소개</Text> 차례예요.{'\n'}사진 3~6장과 자기소개({INTRO_MIN}자 이상)를 채우면{'\n'}1~2일 첫인상 평가 뒤 매칭이 시작돼요.</Text>
            <Text style={[styles.p, { textAlign: 'center' }]}>위치 권한을 허용하면 가까운 사람을 찾아 드려요.{'\n'}정확한 위치는 상대에게 보이지 않아요.</Text>
          </View>
        )}
      </ScrollView>
      <View style={styles.foot}><Button title={step === STEPS.length - 1 ? '가입 완료 · 프로필 채우러 가기' : '다음'} onPress={next} disabled={!canNext[name]} /></View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  progress: { flexDirection: 'row', gap: 6, paddingHorizontal: 20, paddingTop: 12 },
  bar: { flex: 1, height: 4, borderRadius: 2, backgroundColor: color.line },
  body: { padding: 20, gap: 14 },
  step: { color: color.primary, fontWeight: '700', fontSize: 13 },
  h: { fontSize: 22, fontWeight: '800', color: color.text },
  p: { fontSize: 13, color: color.textSub, lineHeight: 19 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 6 },
  slot: { width: '31%', aspectRatio: 3 / 4, borderRadius: radius.m, borderWidth: 1.5, borderStyle: 'dashed', borderColor: color.lineStrong, alignItems: 'center', justifyContent: 'center', backgroundColor: color.surface, overflow: 'hidden' },
  input: { minHeight: 52, borderRadius: radius.m, borderWidth: 1, borderColor: color.lineStrong, backgroundColor: color.surface, paddingHorizontal: 16, fontSize: 16, color: color.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  bad: { color: color.danger, fontSize: 13 },
  linked: { color: color.success, fontWeight: '700', backgroundColor: color.successSoft, padding: 10, borderRadius: radius.m, overflow: 'hidden' },
  agreeAll: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: radius.m, backgroundColor: color.surface2 },
  agree: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 4 },
  box: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: color.lineStrong, textAlign: 'center', lineHeight: 19, color: '#fff', fontWeight: '900', overflow: 'hidden' },
  boxOn: { backgroundColor: color.primary, borderColor: color.primary },
  foot: { padding: 16, borderTopWidth: 1, borderTopColor: color.line, backgroundColor: color.surface },
});
