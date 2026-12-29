/** 후보 카드 — 손가락을 따라 기울며 넘어감. 오른쪽 = 좋아요, 왼쪽 = 넘기기 */
import { useRef } from 'react';
import { Animated, PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { Member } from '@shared/types';
import { INTEREST_MAP, LOOKING_FOR, commonInterests, distanceLabel } from '@shared/constants';
import { GradientPhoto } from '@/components/ui/GradientPhoto';
import { color, radius, shadow } from '@/theme';
import { Icon } from '@/components/ui/Icon';

const THRESHOLD = 110;

export function SwipeCard({ member, mine, onLike, onPass, onOpen }: {
  member: Member; mine: string[]; onLike: () => void; onPass: () => void; onOpen: () => void;
}) {
  const pos = useRef(new Animated.ValueXY()).current;
  const fly = (dir: 1 | -1, done: () => void) =>
    Animated.timing(pos, { toValue: { x: dir * 500, y: 40 }, duration: 220, useNativeDriver: false }).start(() => {
      pos.setValue({ x: 0, y: 0 });
      done();
    });

  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 8,
      onPanResponderMove: Animated.event([null, { dx: pos.x, dy: pos.y }], { useNativeDriver: false }),
      onPanResponderRelease: (_, g) => {
        if (g.dx > THRESHOLD) fly(1, onLike);
        else if (g.dx < -THRESHOLD) fly(-1, onPass);
        else Animated.spring(pos, { toValue: { x: 0, y: 0 }, useNativeDriver: false, friction: 6 }).start();
      },
    }),
  ).current;

  const rotate = pos.x.interpolate({ inputRange: [-300, 0, 300], outputRange: ['-12deg', '0deg', '12deg'] });
  const likeOp = pos.x.interpolate({ inputRange: [0, THRESHOLD], outputRange: [0, 1], extrapolate: 'clamp' });
  const passOp = pos.x.interpolate({ inputRange: [-THRESHOLD, 0], outputRange: [1, 0], extrapolate: 'clamp' });
  const common = commonInterests(member.interests, mine);

  return (
    <>
      <Animated.View {...pan.panHandlers} style={[styles.card, { transform: [{ translateX: pos.x }, { translateY: pos.y }, { rotate }] }]}>
        <Pressable style={{ flex: 1 }} onPress={onOpen} accessibilityLabel={`${member.nickname} 프로필 보기`}>
          <GradientPhoto photo={member.photos[0]} fontSize={110} style={StyleSheet.absoluteFill} />
          <Animated.Text style={[styles.stamp, styles.likeStamp, { opacity: likeOp }]}>좋아요</Animated.Text>
          <Animated.Text style={[styles.stamp, styles.passStamp, { opacity: passOp }]}>넘기기</Animated.Text>
          <LinearGradient colors={['transparent', 'rgba(20,12,14,0.78)']} style={styles.info}>
            <Text style={styles.name}>{member.nickname} <Text style={styles.age}>{member.age}</Text></Text>
            <Text style={styles.meta}>{distanceLabel(member.distanceKm)} · {member.job}</Text>
            <Text style={styles.meta}>{[member.lookingFor && LOOKING_FOR[member.lookingFor].label, member.heightCm && `${member.heightCm}cm`, member.mbti, member.verified?.photo && '사진 인증'].filter(Boolean).join(' · ')}</Text>
            <Text style={styles.intro} numberOfLines={2}>{member.intro}</Text>
            <View style={styles.chips}>
              {member.interests.slice(0, 4).map((i) => (
                <Text key={i} style={[styles.chip, common.includes(i) && styles.chipOn]}>{INTEREST_MAP[i]?.label}</Text>
              ))}
            </View>
            {common.length > 0 && <Text style={styles.common}>공통 관심사 {common.length}개</Text>}
          </LinearGradient>
        </Pressable>
      </Animated.View>
      <View style={styles.buttons}>
        <Pressable onPress={() => fly(-1, onPass)} style={[styles.round, { borderColor: color.lineStrong }]} accessibilityRole="button" accessibilityLabel="넘기기">
          <Icon name="x" size={26} color={color.textSub} strokeWidth={2.2} />
        </Pressable>
        <Pressable onPress={() => fly(1, onLike)} accessibilityRole="button" accessibilityLabel="좋아요">
          <LinearGradient colors={[color.primary, color.primary2]} style={[styles.round, styles.likeBtn]}>
            <Icon name="heart" size={30} color="#fff" fill="#fff" />
          </LinearGradient>
        </Pressable>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, borderRadius: radius.l, overflow: 'hidden', backgroundColor: '#ddd', ...shadow },
  info: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: 18, paddingTop: 80, gap: 6 },
  name: { color: '#fff', fontSize: 28, fontWeight: '800' },
  age: { fontSize: 22, fontWeight: '500' },
  meta: { color: 'rgba(255,255,255,0.9)', fontSize: 14 },
  intro: { color: '#fff', fontSize: 14, lineHeight: 20 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  chip: { color: '#fff', fontSize: 12, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(255,255,255,0.6)', overflow: 'hidden' },
  chipOn: { backgroundColor: 'rgba(255,107,107,0.9)', borderColor: 'transparent', fontWeight: '700' },
  common: { color: '#FFD3CC', fontSize: 13, fontWeight: '700' },
  stamp: { position: 'absolute', top: 40, fontSize: 30, fontWeight: '900', paddingHorizontal: 12, paddingVertical: 4, borderWidth: 4, borderRadius: 10 },
  likeStamp: { left: 24, color: '#2F9E6E', borderColor: '#2F9E6E', transform: [{ rotate: '-14deg' }] },
  passStamp: { right: 24, color: '#fff', borderColor: '#fff', transform: [{ rotate: '14deg' }] },
  buttons: { flexDirection: 'row', justifyContent: 'center', gap: 28, paddingVertical: 16 },
  round: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff', borderWidth: 1 },
  likeBtn: { width: 72, height: 72, borderRadius: 36, borderWidth: 0 },
});
