/** 프로필 수정 (가입 뒤 첫 자기소개 쓰기도 여기) — 사진 추가 · 만남 · 기본 정보(키 · 직업 · 학력 · MBTI · 음주 · 흡연 · 종교) · 자기소개 · 질문 답변 · 관심사 (이 기기에 저장, 상대 화면에도 반영) */
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { LookingFor, ProfilePrompt } from '@shared/types';
import { DRINKING, EDUCATION, HEIGHT_RANGE, INTERESTS, INTRO_MIN, PHOTO_MAX, PHOTO_MIN, LOOKING_FOR, MBTI_LIST, PROFILE_PROMPTS, RELIGION, SMOKING } from '@shared/constants';
import { useData, useMember } from '@/stores/useDataStore';
import { useSession } from '@/stores/useSessionStore';
import { Screen } from '@/components/common/Screen';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { GradientPhoto } from '@/components/ui/GradientPhoto';
import { useToast } from '@/components/ui/Toast';
import { color, radius } from '@/theme';
import type { RootParams } from '@/navigation/types';
import { Icon } from '@/components/ui/Icon';

export default function EditProfileScreen({ navigation }: NativeStackScreenProps<RootParams, 'EditProfile'>) {
  const me = useSession((s) => s.memberId)!;
  const self = useMember(me);
  const data = useData();
  const patch = data.patchProfile;
  const toast = useToast((s) => s.show);
  const [intro, setIntro] = useState(self?.intro ?? '');
  const [photos, setPhotos] = useState(self?.photos ?? []);
  const [picked, setPicked] = useState<string[]>(self?.interests ?? []);
  const [look, setLook] = useState<LookingFor | undefined>(self?.lookingFor);
  const [mbti, setMbti] = useState(self?.mbti);
  const [drinking, setDrinking] = useState(self?.drinking);
  const [smoking, setSmoking] = useState(self?.smoking);
  const [religion, setReligion] = useState(self?.religion);
  const [height, setHeight] = useState(self?.heightCm ? String(self.heightCm) : '');
  const [job, setJob] = useState(self?.job ?? '');
  const [education, setEducation] = useState(self?.education);
  const h = Number(height);
  const heightBad = height !== '' && (!Number.isInteger(h) || h < HEIGHT_RANGE.min || h > HEIGHT_RANGE.max);
  const [prompts, setPrompts] = useState<ProfilePrompt[]>(self?.prompts?.length ? self.prompts : PROFILE_PROMPTS.slice(0, 3).map((q) => ({ q, a: '' })));
  if (!self) return null;
  const need = [intro.trim().length < INTRO_MIN && `자기소개 ${INTRO_MIN}자`, photos.length < PHOTO_MIN && `사진 ${PHOTO_MIN}장`].filter(Boolean) as string[];
  const addPhoto = async () => {
    // 실제 앨범을 열어 보지만, 프로토타입은 고른 사진 대신 예시 이미지를 쓴다 (서버 업로드 없음)
    try {
      const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.5 });
      if (r.canceled) return;
    } catch { /* 웹 · 권한 제약 — 예시 이미지로 계속 */ }
    const PAL: [string, string][] = [['#FBC2EB', '#A6C1EE'], ['#F6D365', '#FDA085'], ['#84FAB0', '#8FD3F4'], ['#E0C3FC', '#8EC5FC'], ['#FFECD2', '#FCB69F']];
    setPhotos((ps) => [...ps, { id: `${me}-p${Date.now()}`, colors: PAL[ps.length % PAL.length], label: '' }]);
  };
  const one = (list: string[], v: string | undefined, set: (x: string) => void) => (
    <View style={styles.wrap}>{list.map((x) => <Chip key={x} small label={x} on={v === x} onPress={() => set(x)} />)}</View>
  );

  return (
    <Screen title="프로필 수정" onBack={() => navigation.goBack()} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 12 }}>
        {!self.intro.trim() && <Text style={styles.welcome}>가입을 마쳤어요! 이제 나를 소개해 주세요.{'\n'}사진 {PHOTO_MIN}장 이상 + 자기소개를 채우면 첫인상 평가(1~2일) 뒤 매칭이 시작돼요.</Text>}
        <Text style={styles.h}>프로필 사진 <Text style={{ color: color.danger, fontSize: 12 }}>필수</Text> <Text style={styles.p}>· {photos.length}/{PHOTO_MAX} · {PHOTO_MIN}장 이상 · 첫 장이 대표</Text></Text>
        {photos.length < PHOTO_MIN && <Text style={styles.warn}>사진을 {PHOTO_MIN - photos.length}장 더 올려 주세요. 얼굴이 잘 보이는 사진이 좋아요.</Text>}
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          {photos.map((p, i) => (
            <View key={p.id}>
              <GradientPhoto photo={p} fontSize={26} style={{ width: 74, height: 98, borderRadius: radius.m, borderWidth: i === 0 ? 3 : 0, borderColor: color.primary }} />
              <Pressable onPress={() => setPhotos((ps) => ps.filter((x) => x.id !== p.id))} style={styles.del} accessibilityRole="button" accessibilityLabel={`사진 ${i + 1} 지우기`}><Icon name="x" size={12} color="#fff" strokeWidth={2.6} /></Pressable>
            </View>
          ))}
          {photos.length < PHOTO_MAX && (
            <Pressable onPress={addPhoto} style={styles.addPhoto} accessibilityRole="button" accessibilityLabel="사진 추가"><Text style={{ fontSize: 26, color: color.primary }}>＋</Text></Pressable>
          )}
        </View>
        <Text style={styles.h}>자기소개 <Text style={{ color: color.danger, fontSize: 12 }}>필수</Text></Text>
        {intro.trim().length < INTRO_MIN && <Text style={styles.warn} accessibilityRole="alert">자기소개({INTRO_MIN}자 이상)를 써야 매칭이 시작돼요. 지금은 다른 사람에게 내 프로필이 보이지 않아요.</Text>}
        <TextInput style={styles.input} multiline maxLength={500} value={intro} onChangeText={setIntro} placeholder="주말엔 주로 뭘 하나요? 어떤 대화를 좋아하나요? 어떤 사람을 만나고 싶나요?" placeholderTextColor={color.textMuted} accessibilityLabel="자기소개" />
        <Text style={[styles.p, intro.trim().length >= INTRO_MIN && { color: color.success }]}>{intro.trim().length} / 500 {intro.trim().length >= INTRO_MIN ? '✓' : `· ${INTRO_MIN - intro.trim().length}자 더`}</Text>
        <Text style={styles.h}>원하는 만남</Text>
        <View style={styles.wrap}>{(Object.keys(LOOKING_FOR) as LookingFor[]).map((k) => <Chip key={k} label={LOOKING_FOR[k].label} on={look === k} onPress={() => setLook(k)} />)}</View>
        <Text style={styles.h}>기본 정보 <Text style={styles.p}>· 선택 · 프로필에 보여요</Text></Text>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={styles.p}>키</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <TextInput style={[styles.input, styles.short, heightBad && { borderColor: color.danger }]} value={height} onChangeText={(t) => setHeight(t.replace(/[^0-9]/g, '').slice(0, 3))} keyboardType="number-pad" placeholder="170" placeholderTextColor={color.textMuted} accessibilityLabel="키 (cm)" />
              <Text style={styles.p}>cm</Text>
            </View>
          </View>
          <View style={{ flex: 2, gap: 4 }}>
            <Text style={styles.p}>직업</Text>
            <TextInput style={[styles.input, styles.short]} value={job} onChangeText={setJob} maxLength={20} placeholder="예) 디자이너" placeholderTextColor={color.textMuted} accessibilityLabel="직업" />
          </View>
        </View>
        {heightBad && <Text style={styles.warn}>키는 {HEIGHT_RANGE.min}~{HEIGHT_RANGE.max}cm 사이 숫자로 적어 주세요.</Text>}
        <Text style={styles.p}>학력</Text>
        {one(EDUCATION, education, setEducation)}
        <Text style={styles.h}>MBTI</Text>
        {one(MBTI_LIST, mbti, setMbti)}
        <Text style={styles.h}>음주 · 흡연 · 종교</Text>
        {one(DRINKING, drinking, setDrinking)}
        {one(SMOKING, smoking, setSmoking)}
        {one(RELIGION, religion, setReligion)}
        <Text style={styles.h}>질문 답변 <Text style={styles.p}>· 상대가 말 걸기 쉬워져요</Text></Text>
        {prompts.map((pr, i) => (
          <View key={i} style={{ gap: 6 }}>
            <View style={styles.wrap}>{PROFILE_PROMPTS.map((q) => <Chip key={q} small label={q} on={pr.q === q} onPress={() => setPrompts((ps) => ps.map((x, j) => (j === i ? { ...x, q } : x)))} />)}</View>
            <TextInput style={[styles.input, { minHeight: 56 }]} maxLength={80} placeholder={`${pr.q} …`} placeholderTextColor={color.textMuted} value={pr.a} onChangeText={(a) => setPrompts((ps) => ps.map((x, j) => (j === i ? { ...x, a } : x)))} accessibilityLabel={pr.q} />
          </View>
        ))}
        <Text style={styles.h}>관심사 ({picked.length}개)</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {INTERESTS.map((i) => <Chip key={i.id} label={i.label} on={picked.includes(i.id)} onPress={() => setPicked((p) => (p.includes(i.id) ? p.filter((x) => x !== i.id) : [...p, i.id]))} />)}
        </View>
      </ScrollView>
      <View style={{ padding: 16, borderTopWidth: 1, borderTopColor: color.line }}>
        <Button title={need.length ? `저장 · 남은 필수 ${need.join(' · ')}` : '저장'} onPress={() => {
          if (heightBad) { toast(`키는 ${HEIGHT_RANGE.min}~${HEIGHT_RANGE.max}cm 사이로 적어 주세요.`); return; }
          patch(me, { intro: intro.trim(), interests: picked, photos, lookingFor: look, mbti, drinking, smoking, religion, education, job: job.trim() || undefined, heightCm: height ? h : undefined, prompts: prompts.filter((x) => x.a.trim()).map((x) => ({ q: x.q, a: x.a.trim() })) });
          toast(need.length ? `저장했어요 · ${need.join(' · ')}을(를) 채워야 매칭돼요` : data.scoreOf(me).inReview ? '저장했어요. 첫인상 평가가 시작됐어요' : '저장했어요');
          navigation.goBack();
        }} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  h: { fontSize: 15, fontWeight: '700', color: color.text, marginTop: 6 },
  p: { fontSize: 12, color: color.textSub, fontWeight: '400' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  del: { position: 'absolute', top: -6, right: -6, width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(31,26,28,.75)', alignItems: 'center', justifyContent: 'center' },
  welcome: { fontSize: 15, fontWeight: '700', color: color.text, backgroundColor: color.primarySoft, borderRadius: radius.m, padding: 14, lineHeight: 22 },
  addPhoto: { width: 74, height: 98, borderRadius: radius.m, borderWidth: 1.5, borderStyle: 'dashed', borderColor: color.lineStrong, alignItems: 'center', justifyContent: 'center', backgroundColor: color.surface },
  warn: { fontSize: 13, color: color.danger, backgroundColor: color.dangerSoft, borderRadius: radius.m, padding: 10, lineHeight: 19 },
  input: { minHeight: 130, borderRadius: radius.m, borderWidth: 1, borderColor: color.lineStrong, backgroundColor: color.surface, padding: 14, fontSize: 15, textAlignVertical: 'top', color: color.text },
  short: { minHeight: 48, flex: 1, paddingVertical: 10, textAlignVertical: 'center' },
});
