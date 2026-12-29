/**
 * 자기소개 안내 — 자기소개가 비면 매칭(탐색 · 좋아요 · OK · 랜덤)이 막힌다.
 * ProfileBanner : 홈 맨 위 경고 + 「자기소개 쓰러 가기」
 * ProfileLock   : 탐색 탭을 덮는 잠금 화면
 * ProfileNudge  : 로그인 직후 한 번 뜨는 안내 창
 * ReviewCard · ReviewLock : 가입 후 외모 평가 기간(48시간) — 끝나야 매칭 시작
 */
import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { INTRO_MIN, PHOTO_MIN, profileCheck } from '@shared/constants';
import { useData, useMember } from '@/stores/useDataStore';
import { useSession } from '@/stores/useSessionStore';
import { Button } from '@/components/ui/Button';
import { color, radius } from '@/theme';
import { Icon } from '@/components/ui/Icon';

export function useProfileState() {
  const me = useSession((s) => s.memberId);
  const m = useMember(me);
  return profileCheck(m);
}

export function ProfileBanner({ onWrite }: { onWrite: () => void }) {
  const st = useProfileState();
  if (st.ready && st.missing.length === 0) return null;
  const hard = !st.ready;
  return (
    <View style={[styles.banner, hard ? styles.bannerHard : styles.bannerSoft]} accessibilityRole="alert">
      <Text style={[styles.bT, { color: hard ? color.danger : color.warning }]}>{hard ? `${st.required.join(' · ')}을(를) 채워야 매칭을 시작할 수 있어요` : `프로필 ${st.percent}% — 조금만 더 채워 볼까요?`}</Text>
      <Text style={styles.bS}>{hard ? `지금은 탐색 · 좋아요 · 랜덤 연결이 잠겨 있고, 다른 사람에게도 내 프로필이 보이지 않아요. (자기소개 ${INTRO_MIN}자 이상 · 사진 ${PHOTO_MIN}장 이상)` : `남은 항목: ${st.missing.join(' · ')}`}</Text>
      <Pressable onPress={onWrite} style={[styles.bBtn, { backgroundColor: hard ? color.danger : color.warning }]} accessibilityRole="button" accessibilityLabel="프로필 채우러 가기">
        <Text style={styles.bBtnT}>{hard ? '프로필 채우러 가기 ›' : '나머지 채우기 ›'}</Text>
      </Pressable>
    </View>
  );
}

export function ProfileLock({ onWrite }: { onWrite: () => void }) {
  const st = useProfileState();
  return (
    <View style={styles.lock}>
      <Icon name="lock" size={48} color={color.textMuted} strokeWidth={1.5} />
      <Text style={styles.lockT}>프로필을 채우면 열려요</Text>
      <Text style={styles.lockS}>어떤 사람인지 알아야 상대도 마음을 열 수 있어요.{'\n'}자기소개({INTRO_MIN}자 이상)와 사진({PHOTO_MIN}장 이상)을 채우면{'\n'}근처 · 랜덤 탐색과 좋아요를 쓸 수 있어요.</Text>
      <Text style={[styles.lockM, { color: color.danger }]}>남은 필수 · {st.required.join(' · ')}</Text>
      <Button title="프로필 채우러 가기" onPress={onWrite} style={{ alignSelf: 'stretch', marginTop: 8 }} />
    </View>
  );
}

/** 로그인할 때마다(이 화면이 처음 그려질 때) 자기소개가 비었으면 한 번 띄운다 */
export function ProfileNudge({ onWrite }: { onWrite: () => void }) {
  const st = useProfileState();
  const me = useSession((s) => s.memberId);
  const just = useSession((s) => s.justSignedUp);
  const setJust = useSession((s) => s.setJustSignedUp);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!me) return;
    // 방금 가입 → 안내 창 없이 바로 자기소개 쓰기로 · 그 뒤 로그인부터는 비어 있으면 안내 창
    if (just) { setJust(false); onWrite(); return; }
    if (!st.ready) setOpen(true);
  }, [me]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Modal visible={open && !st.ready} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
      <View style={styles.back}>
        <View style={styles.box} accessibilityRole="alert">
          <View style={{ alignItems: 'center' }}><Icon name="pencil" size={40} color={color.primary} strokeWidth={1.6} /></View>
          <Text style={styles.boxT}>프로필이 아직 비어 있어요</Text>
          <Text style={styles.boxS}>{st.required.join(' · ')}을(를) 채우기 전에는{'\n'}매칭이 되지 않아요. 지금 1분만 채워 볼까요?</Text>
          <Button title="지금 쓰러 가기" onPress={() => { setOpen(false); onWrite(); }} />
          <Button title="나중에 할게요" kind="ghost" onPress={() => setOpen(false)} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  banner: { borderRadius: radius.l, padding: 14, gap: 6, borderWidth: 1 },
  bannerHard: { backgroundColor: color.dangerSoft, borderColor: '#F5C2C2' },
  bannerSoft: { backgroundColor: color.warningSoft, borderColor: '#F0D3A8' },
  bT: { fontSize: 15, fontWeight: '800' },
  bS: { fontSize: 13, color: color.textSub, lineHeight: 19 },
  bBtn: { alignSelf: 'flex-start', marginTop: 4, height: 36, paddingHorizontal: 14, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  bBtnT: { color: '#fff', fontWeight: '800', fontSize: 14 },
  lock: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 10 },
  lockT: { fontSize: 20, fontWeight: '800', color: color.text },
  lockS: { fontSize: 14, color: color.textSub, textAlign: 'center', lineHeight: 21 },
  lockM: { fontSize: 12, color: color.textMuted, textAlign: 'center' },
  back: { flex: 1, backgroundColor: 'rgba(31,26,28,.45)', alignItems: 'center', justifyContent: 'center', padding: 28 },
  box: { width: '100%', maxWidth: 340, backgroundColor: color.surface, borderRadius: radius.l, padding: 22, gap: 10 },
  boxT: { fontSize: 19, fontWeight: '800', color: color.text, textAlign: 'center' },
  boxS: { fontSize: 14, color: color.textSub, textAlign: 'center', lineHeight: 21, marginBottom: 6 },
});

/** 평가 기간 남은 시간 · 받은 평가 수 */
export function useReview() {
  const me = useSession((s) => s.memberId)!;
  const data = useData();
  const st = data.scoreOf(me);
  const left = st.reviewUntil ? Math.max(0, new Date(st.reviewUntil).getTime() - Date.now()) : 0;
  const h = Math.floor(left / 3600_000);
  const mm = Math.floor((left % 3600_000) / 60_000);
  return { ...st, leftText: h > 0 ? `${h}시간 ${mm}분` : `${mm}분`, finish: () => data.finishReview(me) };
}

/** 홈 — 평가 기간이면 진행 카드, 끝났으면 내 점수 한 줄 */
export function ReviewCard() {
  const r = useReview();
  if (!r.inReview) return null;
  return (
    <View style={[styles.banner, { backgroundColor: color.infoSoft, borderColor: '#C9DBF5' }]}>
      <Text style={[styles.bT, { color: color.info }]}>⏳ 첫인상 평가가 진행 중이에요</Text>
      <Text style={styles.bS}>가입 후 1~2일 동안 이성 회원들이 사진을 보고 1~5점으로 평가해요. 끝나면 점수가 비슷한 사람과 먼저 매칭돼요.</Text>
      <Text style={styles.bS}>남은 시간 <Text style={{ fontWeight: '800', color: color.text }}>{r.leftText}</Text> · 받은 평가 <Text style={{ fontWeight: '800', color: color.text }}>{r.count}개</Text></Text>
      <Pressable onPress={r.finish} style={[styles.bBtn, { backgroundColor: color.info }]} accessibilityRole="button" accessibilityLabel="평가 기간 바로 끝내기">
        <Text style={styles.bBtnT}>평가 기간 바로 끝내기 (시연)</Text>
      </Pressable>
    </View>
  );
}

/** 탐색 — 평가 기간 동안 잠금 */
export function ReviewLock({ onRate }: { onRate: () => void }) {
  const r = useReview();
  return (
    <View style={styles.lock}>
      <Icon name="hourglass" size={48} color={color.textMuted} strokeWidth={1.5} />
      <Text style={styles.lockT}>첫인상 평가가 끝나면 열려요</Text>
      <Text style={styles.lockS}>이성 회원들의 평가(1~5점)로 내 점수가 정해지면{'\n'}점수가 비슷한 사람부터 보여 드려요.{'\n'}남은 시간 {r.leftText} · 받은 평가 {r.count}개</Text>
      <Button title="그동안 새 회원 평가하기" kind="outline" onPress={onRate} style={{ alignSelf: 'stretch', marginTop: 8 }} />
      <Button title="평가 기간 바로 끝내기 (시연)" onPress={r.finish} style={{ alignSelf: 'stretch' }} />
    </View>
  );
}
