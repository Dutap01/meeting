/**
 * 예시(mock) 데이터 — 프로토타입 전용. 실제 사람 · 사진이 아니다.
 * app · frontend 가 같은 회원 · 대화 · 신고를 보게 한 곳에 둔다.
 *
 * 임시 계정 (예시 전용 — 운영에 넣지 않는다)
 *   관리자 admin / 1234 · 사용자 user1 / 1234 · user2 / 1234
 */
import { phoneKey } from '../safety';
import type { Rating, LikeRequest, LookingFor, ProfilePrompt, DemoAccount, Match, Member, Message, Photo, Report, Sanction } from '../types';

/** 예시 데이터의 「오늘」 */
export const MOCK_NOW = '2026-12-24T15:00:00+09:00';

const PALETTES: [string, string][] = [
  ['#FF9A8B', '#FF6A88'],
  ['#FBC2EB', '#A6C1EE'],
  ['#FDCB82', '#F78CA0'],
  ['#A1C4FD', '#C2E9FB'],
  ['#F6D365', '#FDA085'],
  ['#84FAB0', '#8FD3F4'],
  ['#FCCB90', '#D57EEB'],
  ['#E0C3FC', '#8EC5FC'],
  ['#FFECD2', '#FCB69F'],
  ['#C1DFC4', '#DEECDD'],
];

function photos(seed: number, label: string, count = 3): Photo[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `p${seed}-${i}`,
    colors: PALETTES[(seed + i * 3) % PALETTES.length],
    label: i === 0 ? label : '', // 두 번째 사진부터는 사진 아이콘 (예시 데이터)
  }));
}

function ago(minutes: number): string {
  return new Date(new Date(MOCK_NOW).getTime() - minutes * 60_000).toISOString();
}

interface Seed {
  nickname: string;
  gender: 'M' | 'F';
  age: number;
  region: string;
  km: number;
  intro: string;
  interests: string[];
  job: string;
  height: number;
}

const SEEDS: Seed[] = [
  { nickname: '하늘', gender: 'F', age: 27, region: '서울 마포구', km: 0.8, intro: '주말엔 한강에서 러닝하고 카페 찾아다녀요. 맛있는 커피 좋아하는 분이면 좋겠어요.', interests: ['running', 'cafe', 'photo', 'travel'], job: '디자이너', height: 164 },
  { nickname: '도윤', gender: 'M', age: 30, region: '서울 용산구', km: 2.4, intro: '요리하는 걸 좋아해서 친구들 초대해 파스타 자주 해요. 같이 맛집 탐방해요!', interests: ['cooking', 'food', 'wine', 'movie'], job: '개발자', height: 178 },
  { nickname: '서연', gender: 'F', age: 25, region: '서울 성동구', km: 3.6, intro: '전시 보고 산책하는 게 제일 좋아요. 조용한 대화 좋아해요.', interests: ['exhibit', 'book', 'cafe', 'plant'], job: '마케터', height: 161 },
  { nickname: '민준', gender: 'M', age: 29, region: '서울 강남구', km: 6.2, intro: '테니스 2년 차! 운동 같이 할 사람 구해요 🎾', interests: ['tennis', 'gym', 'drive', 'music'], job: '회계사', height: 181 },
  { nickname: '지우', gender: 'F', age: 28, region: '서울 서대문구', km: 1.9, intro: '강아지 두 마리 키워요. 동물 좋아하는 분 환영 🐶', interests: ['pet', 'hiking', 'camping', 'photo'], job: '간호사', height: 166 },
  { nickname: '현우', gender: 'M', age: 32, region: '경기 고양시', km: 12.5, intro: '캠핑 장비 욕심 많은 사람. 별 보러 가요.', interests: ['camping', 'drive', 'photo', 'travel'], job: '공무원', height: 175 },
  { nickname: '유나', gender: 'F', age: 26, region: '서울 종로구', km: 4.1, intro: '공연 덕후. 뮤지컬이나 콘서트 같이 갈 분!', interests: ['concert', 'music', 'movie', 'baking'], job: '대학원생', height: 158 },
  { nickname: '시우', gender: 'M', age: 27, region: '서울 동작구', km: 5.3, intro: '게임도 운동도 열심히. 재밌게 대화해요 :)', interests: ['game', 'gym', 'food', 'movie'], job: '연구원', height: 177 },
  { nickname: '채원', gender: 'F', age: 30, region: '서울 송파구', km: 8.7, intro: '요가 강사예요. 건강하게 사는 거 좋아해요.', interests: ['yoga', 'swim', 'cooking', 'travel'], job: '요가 강사', height: 167 },
  { nickname: '준서', gender: 'M', age: 31, region: '서울 영등포구', km: 3.0, intro: '책 읽고 글 쓰는 사람. 좋아하는 책 이야기해요.', interests: ['book', 'cafe', 'exhibit', 'running'], job: '편집자', height: 173 },
  { nickname: '소율', gender: 'F', age: 24, region: '경기 성남시', km: 15.2, intro: '베이킹이 취미라 주말마다 뭔가 구워요 🧁', interests: ['baking', 'cafe', 'drawing', 'plant'], job: '취업 준비', height: 160 },
  { nickname: '태윤', gender: 'M', age: 28, region: '서울 광진구', km: 2.1, intro: '등산 좋아하고 맛집 찾는 거 좋아해요. 산 정상에서 먹는 김밥 최고.', interests: ['hiking', 'food', 'running', 'travel'], job: '영업', height: 180 },
  { nickname: '다은', gender: 'F', age: 29, region: '서울 강서구', km: 7.4, intro: '와인 한 잔에 영화 한 편이면 행복해요.', interests: ['wine', 'movie', 'music', 'cooking'], job: '승무원', height: 169 },
  { nickname: '은호', gender: 'M', age: 26, region: '서울 관악구', km: 4.8, intro: '사진 찍으러 여기저기 다녀요. 필름 카메라 좋아해요.', interests: ['photo', 'exhibit', 'drive', 'cafe'], job: '사진가', height: 176 },
  { nickname: '나연', gender: 'F', age: 27, region: '서울 노원구', km: 11.0, intro: '식물 키우는 집순이지만 여행 가면 누구보다 부지런해요.', interests: ['plant', 'travel', 'book', 'yoga'], job: '교사', height: 163 },
  { nickname: '지호', gender: 'M', age: 33, region: '인천 연수구', km: 24.0, intro: '수영이랑 드라이브 좋아해요. 바다 보러 가요 🌊', interests: ['swim', 'drive', 'camping', 'music'], job: '엔지니어', height: 179 },
];

const user1: Member = {
  id: 'm-user1',
  loginId: 'user1',
  nickname: '봄날',
  gender: 'F',
  age: 28,
  region: '서울 마포구',
  distanceKm: 0,
  intro: '여행 좋아하고, 맛있는 거 찾아 먹는 걸 좋아해요. 대화가 잘 통하는 사람이면 좋겠어요 :)',
  interests: ['travel', 'food', 'cafe', 'movie', 'running'],
  photos: photos(1, '봄', 4),
  job: '기획자',
  heightCm: 163,
  score: 3.8,
  scoreCount: 27,
  education: '대학교',
  mbti: 'ENFP',
  drinking: '가끔',
  smoking: '비흡연',
  religion: '무교',
  lookingFor: 'SERIOUS',
  prompts: [
    { q: '주말엔 보통', a: '토요일 아침엔 망원 한강 러닝, 오후엔 새로 생긴 카페 탐방' },
    { q: '이런 사람이 좋아요', a: '맛있는 걸 먹으면 사진부터 찍어서 보내 주는 사람' },
    { q: '첫 만남은 이렇게', a: '가볍게 커피 한 잔 하고 마음 맞으면 저녁까지!' },
  ],
  verified: { phone: true, photo: true },
  status: 'ACTIVE',
  joinedAt: ago(60 * 24 * 40),
  lastActiveAt: ago(2),
  online: true,
  reportCount: 0,
};

const user2: Member = {
  id: 'm-user2',
  loginId: 'user2',
  nickname: '여름바다',
  gender: 'M',
  age: 30,
  region: '서울 서대문구',
  distanceKm: 1.6,
  intro: '주말엔 러닝하고 새로운 맛집 찾아다녀요. 영화 이야기 좋아해요 🎬',
  interests: ['running', 'food', 'movie', 'travel', 'music'],
  photos: photos(4, '여', 4),
  job: '개발자',
  heightCm: 177,
  score: 3.6,
  scoreCount: 22,
  education: '대학교',
  mbti: 'ISTP',
  drinking: '가끔',
  smoking: '비흡연',
  religion: '무교',
  lookingFor: 'FRIEND_FIRST',
  prompts: [
    { q: '주말엔 보통', a: '아침 10km 러닝 후 브런치, 저녁엔 영화 한 편' },
    { q: '요즘 빠져 있는 것', a: '하프 마라톤 준비 중이에요. 기록 2시간 안쪽이 목표!' },
    { q: '나를 한마디로', a: '말수는 적은데 리액션은 큰 사람' },
  ],
  verified: { phone: true, photo: false },
  status: 'ACTIVE',
  joinedAt: ago(60 * 24 * 32),
  lastActiveAt: ago(5),
  online: true,
  reportCount: 1,
};

const MBTIS = ['INFP', 'ESTJ', 'INFJ', 'ESTP', 'ENFJ', 'ISTJ', 'ESFP', 'INTP', 'ISFJ', 'INTJ', 'ISFP', 'ENTP', 'ESFJ', 'ISTP', 'INFJ', 'ENTJ'];
const LOOKS: LookingFor[] = ['SERIOUS', 'FRIEND_FIRST', 'CASUAL'];
const EDUS = ['대학교', '대학원', '대학교', '전문대', '대학교'];
const WEEKEND: Record<string, string> = {
  running: '한강 따라 러닝하고 시원한 거 한 잔', cafe: '조용한 동네 카페에서 책 읽기', cooking: '장 봐서 파스타 만들어 친구들 부르기', exhibit: '전시 보고 근처 골목 산책',
  tennis: '아침 테니스 레슨 후 브런치', pet: '강아지들이랑 공원 산책', camping: '금요일 밤 출발해서 캠핑장', concert: '공연 예매해 둔 거 보러 가기',
  game: '친구들이랑 보드게임 카페', yoga: '아침 요가하고 건강한 한 끼', book: '서점 구경하고 마음에 드는 책 한 권', baking: '스콘 굽고 사진 찍기',
  hiking: '근교 산 오르고 정상에서 김밥', wine: '와인 바에서 한 잔', photo: '필름 카메라 들고 동네 한 바퀴', plant: '베란다 식물 분갈이', swim: '수영장 갔다가 바다 드라이브',
};
const LIKE_TYPE = ['대화가 잘 통하고 잘 웃는 사람', '약속 시간 잘 지키는 다정한 사람', '취미를 같이 해 볼 수 있는 사람', '솔직하고 표현 잘하는 사람', '배려심 깊고 차분한 사람'];
const FIRST_MEET = ['동네 카페에서 가볍게 커피', '맛집 하나 정해서 저녁', '산책하면서 이야기', '전시나 공연 같이 보기'];

/** 확정 외모 점수 (예시) — 이성 평가 평균 */
const SCORES = [3.8, 3.9, 4.1, 4.4, 3.4, 3.1, 4.6, 3.2, 3.3, 3.5, 2.7, 3.7, 4.8, 3.0, 3.0, 2.6];

const others: Member[] = SEEDS.map((s, i) => ({
  score: SCORES[i],
  scoreCount: 14 + ((i * 7) % 30),
  id: `m-${String(i + 1).padStart(3, '0')}`,
  nickname: s.nickname,
  gender: s.gender,
  age: s.age,
  region: s.region,
  distanceKm: s.km,
  intro: s.intro,
  interests: s.interests,
  photos: photos(i + 5, s.nickname.slice(0, 1)),
  job: s.job,
  heightCm: s.height,
  education: EDUS[i % EDUS.length],
  mbti: MBTIS[i],
  drinking: ['가끔', '안 마셔요', '자주', '가끔'][i % 4],
  smoking: i % 5 === 3 ? '가끔' : '비흡연',
  religion: ['무교', '무교', '기독교', '무교', '불교', '천주교'][i % 6],
  lookingFor: LOOKS[i % 3],
  prompts: [
    { q: '주말엔 보통', a: WEEKEND[s.interests[0]] ?? '친구들 만나서 맛있는 거 먹기' },
    { q: '이런 사람이 좋아요', a: LIKE_TYPE[i % LIKE_TYPE.length] },
    { q: '첫 만남은 이렇게', a: FIRST_MEET[i % FIRST_MEET.length] },
  ] as ProfilePrompt[],
  verified: { phone: true, photo: i % 3 !== 1 },
  status: i === 7 ? 'SUSPENDED' : i === 13 ? 'BANNED' : 'ACTIVE',
  joinedAt: ago(60 * 24 * (3 + i * 4)),
  lastActiveAt: ago(10 + i * 47),
  online: i % 3 !== 2,
  reportCount: i === 7 ? 2 : i === 13 ? 4 : i === 3 ? 1 : 0,
}));

/**
 * 방금 가입해 외모 평가를 받는 중인 회원 (예시) — 평가 기간(48시간) 동안은 매칭되지 않고,
 * 이성 회원의 「평가하기」에 나온다. 평가 기간은 앱을 연 시각 기준으로 잡는다.
 */
const inReview = (h: number) => new Date(Date.now() + h * 3600_000).toISOString();
const NEWBIES: Member[] = [
  { nickname: '봄비', gender: 'F' as const, age: 26, km: 2.2, intro: '비 오는 날 카페 창가 자리 좋아해요. 따뜻한 대화 나눠요 ☔', interests: ['cafe', 'book', 'music'], job: '디자이너', h: 30, n: 3 },
  { nickname: '세아', gender: 'F' as const, age: 29, km: 4.5, intro: '퇴근 후엔 필라테스, 주말엔 맛집 탐방! 같이 먹으러 다녀요.', interests: ['food', 'yoga', 'travel'], job: '약사', h: 41, n: 1 },
  { nickname: '이안', gender: 'M' as const, age: 30, km: 1.4, intro: '러닝 크루 3년 차예요. 아침 공기 좋아하는 분이면 좋겠어요 🏃', interests: ['running', 'cafe', 'travel'], job: 'PM', h: 28, n: 4 },
  { nickname: '도하', gender: 'M' as const, age: 27, km: 3.8, intro: '기타 치고 노래 부르는 걸 좋아해요. 공연 같이 보러 가요 🎸', interests: ['music', 'concert', 'movie'], job: '음향 엔지니어', h: 44, n: 0 },
].map((s, i) => ({
  id: `m-1${String(i + 1).padStart(2, '0')}`,
  nickname: s.nickname,
  gender: s.gender,
  age: s.age,
  region: '서울 마포구',
  distanceKm: s.km,
  intro: s.intro,
  interests: s.interests,
  photos: photos(40 + i, s.nickname.slice(0, 1)),
  job: s.job,
  lookingFor: (['SERIOUS', 'FRIEND_FIRST', 'CASUAL', 'SERIOUS'] as const)[i],
  verified: { phone: true, photo: false },
  scoreCount: s.n,
  reviewUntil: inReview(s.h),
  status: 'ACTIVE' as const,
  joinedAt: ago(60 * (48 - s.h)),
  lastActiveAt: ago(5),
  online: true,
  reportCount: 0,
}));

/**
 * 예시 회원 휴대폰 번호 (시연 전용 · 실제 번호 아님) — 저장소에는 키(해시)와 끝 4자리만 남는다.
 * user1 010-1000-0001 · user2 010-1000-0002 · m-001~ 010-2000-0001~ · m-101~ 010-3000-0101~
 * 예) 영구 정지된 m-014 의 010-2000-0014 로는 다시 가입할 수 없다.
 */
export function demoPhoneOf(id: string): string {
  if (id === 'm-user1') return '01010000001';
  if (id === 'm-user2') return '01010000002';
  const n = id.replace(/\D/g, '').padStart(4, '0');
  return (id.startsWith('m-1') && id.length === 5 ? '0103000' : '0102000') + n;
}

export const MOCK_MEMBERS: Member[] = [user1, user2, ...others, ...NEWBIES].map((m) => {
  const d = demoPhoneOf(m.id);
  return { ...m, phoneKey: phoneKey(d), phoneTail: d.slice(-4) };
});

/** 평가 중인 회원이 이미 받은 평가 (예시) — 평가자는 일반 예시 회원 */
export const MOCK_RATINGS: Rating[] = NEWBIES.flatMap((m, i) =>
  Array.from({ length: m.scoreCount ?? 0 }, (_, k) => ({
    target: m.id,
    rater: others.filter((o) => o.gender !== m.gender)[k].id,
    score: ([4, 3, 5, 4, 3] as const)[(i + k) % 5],
    at: ago(60 * (k + 1)),
  })),
);

/** 받은 좋아요 (처음 상태) — 받은 사람이 OK 해야 대화방이 열린다 */
export const MOCK_LIKE_REQUESTS: LikeRequest[] = [
  { id: 'lk-001', from: 'm-002', to: 'm-user1', createdAt: ago(40), status: 'PENDING' },
  { id: 'lk-002', from: 'm-012', to: 'm-user1', createdAt: ago(60 * 5), status: 'PENDING' },
  { id: 'lk-003', from: 'm-003', to: 'm-user2', createdAt: ago(25), status: 'PENDING' },
  { id: 'lk-004', from: 'm-009', to: 'm-user2', createdAt: ago(60 * 7), status: 'PENDING' },
];

export const DEMO_ACCOUNTS: DemoAccount[] = [
  { loginId: 'admin', password: '1234', role: 'ADMIN', name: '운영자' },
  { loginId: 'user1', password: '1234', role: 'USER', memberId: user1.id, name: user1.nickname },
  { loginId: 'user2', password: '1234', role: 'USER', memberId: user2.id, name: user2.nickname },
];

/** user1 ↔ user2 대화 — 두 계정을 번갈아 로그인해 같은 대화방을 본다 */
export const DEMO_ROOM_ID = 'r-demo';

export const MOCK_MATCHES: Match[] = [
  { id: DEMO_ROOM_ID, type: 'NEARBY', memberIds: [user1.id, user2.id], createdAt: ago(60 * 26), status: 'ACTIVE', messageCount: 8, lastMessageAt: ago(12) },
  { id: 'r-002', type: 'RANDOM', memberIds: [user1.id, 'm-010'], createdAt: ago(60 * 50), status: 'ACTIVE', messageCount: 4, lastMessageAt: ago(60 * 5) },
  { id: 'r-003', type: 'NEARBY', memberIds: [user2.id, 'm-001'], createdAt: ago(60 * 30), status: 'ACTIVE', messageCount: 3, lastMessageAt: ago(60 * 3) },
  { id: 'r-004', type: 'RANDOM', memberIds: [user2.id, 'm-008'], createdAt: ago(60 * 72), status: 'LEFT', leftBy: user2.id, messageCount: 6, lastMessageAt: ago(60 * 70) },
  { id: 'r-005', type: 'NEARBY', memberIds: ['m-002', 'm-003'], createdAt: ago(60 * 8), status: 'ACTIVE', messageCount: 21, lastMessageAt: ago(30) },
  { id: 'r-006', type: 'RANDOM', memberIds: ['m-004', 'm-005'], createdAt: ago(60 * 20), status: 'ACTIVE', messageCount: 9, lastMessageAt: ago(90) },
  { id: 'r-007', type: 'NEARBY', memberIds: ['m-006', 'm-009'], createdAt: ago(60 * 44), status: 'LEFT', leftBy: 'm-009', messageCount: 2, lastMessageAt: ago(60 * 40) },
  { id: 'r-008', type: 'RANDOM', memberIds: ['m-014', 'm-013'], createdAt: ago(60 * 90), status: 'CLOSED_BY_ADMIN', messageCount: 15, lastMessageAt: ago(60 * 80) },
  { id: 'r-009', type: 'NEARBY', memberIds: ['m-012', 'm-015'], createdAt: ago(60 * 3), status: 'ACTIVE', messageCount: 5, lastMessageAt: ago(20) },
  { id: 'r-010', type: 'RANDOM', memberIds: ['m-007', 'm-016'], createdAt: ago(60 * 12), status: 'ACTIVE', messageCount: 11, lastMessageAt: ago(45) },
];

function msg(id: string, roomId: string, senderId: string, minutesAgo: number, text: string, read = true): Message {
  return { id, roomId, senderId, kind: 'TEXT', text, sentAt: ago(minutesAgo), read };
}

export const MOCK_MESSAGES: Message[] = [
  { id: 'x0', roomId: DEMO_ROOM_ID, senderId: 'system', kind: 'SYSTEM', text: '서로 좋아요를 눌러 대화가 시작됐어요. 공통 관심사: 여행 · 맛집 · 영화 · 러닝', sentAt: ago(60 * 26), read: true },
  msg('x1', DEMO_ROOM_ID, user2.id, 60 * 25, '안녕하세요! 프로필 보니까 러닝 하시던데 주로 어디서 뛰세요?'),
  msg('x2', DEMO_ROOM_ID, user1.id, 60 * 24, '안녕하세요 :) 저는 망원 한강공원이요! 거기 노을 질 때 뛰면 최고예요'),
  msg('x3', DEMO_ROOM_ID, user2.id, 60 * 24 - 5, '오 저도 가끔 가요. 혹시 근처 맛집도 아세요?'),
  msg('x4', DEMO_ROOM_ID, user1.id, 60 * 23, '망원시장 쪽에 칼국수 집 진짜 맛있어요 🍜'),
  { id: 'x5', roomId: DEMO_ROOM_ID, senderId: user1.id, kind: 'IMAGE', media: { colors: ['#F6D365', '#FDA085'], label: '' }, sentAt: ago(60 * 23 - 1), read: true },
  msg('x6', DEMO_ROOM_ID, user2.id, 60 * 2, '와 사진 보니까 배고파지네요 ㅎㅎ'),
  msg('x7', DEMO_ROOM_ID, user2.id, 12, '이번 주말에 러닝 같이 하실래요?', false),

  msg('y1', 'r-002', 'm-010', 60 * 49, '랜덤으로 만났네요 반가워요!'),
  msg('y2', 'r-002', user1.id, 60 * 48, '반가워요~ 책 좋아하신다고 봤어요'),
  msg('y3', 'r-002', 'm-010', 60 * 6, '요즘 읽는 책 추천해 드릴까요?'),
  msg('y4', 'r-002', 'm-010', 60 * 5, '에세이 좋아하시면 딱일 거예요', false),

  msg('z1', 'r-003', 'm-001', 60 * 29, '안녕하세요! 러닝 크루 하세요?'),
  msg('z2', 'r-003', user2.id, 60 * 28, '아뇨 혼자 뛰어요 ㅎㅎ'),
  msg('z3', 'r-003', 'm-001', 60 * 3, '저희 크루 한번 놀러 오세요!', false),
];

/** 신고 근거 — 신고 시점 앞뒤 메시지만 첨부된다 (운영자는 일반 대화를 볼 수 없다) */
export const MOCK_REPORTS: Report[] = [
  {
    id: 'rp-001',
    reporterId: user1.id,
    targetId: 'm-008',
    roomId: 'r-011',
    reason: 'SCAM',
    detail: '대화 시작하자마자 투자 앱 링크를 보내면서 돈을 넣어 보라고 했어요.',
    evidence: [
      msg('e1', 'r-011', 'm-008', 60 * 5, '안녕하세요 혹시 재테크 관심 있으세요?'),
      msg('e2', 'r-011', user1.id, 60 * 5 - 2, '아니요 별로요..'),
      msg('e3', 'r-011', 'm-008', 60 * 5 - 3, '제가 쓰는 앱 있는데 한 달에 30% 수익 나요. 링크 보내드릴게요'),
    ],
    createdAt: ago(60 * 4),
    status: 'PENDING',
  },
  {
    id: 'rp-002',
    reporterId: 'm-003',
    targetId: 'm-014',
    roomId: 'r-012',
    reason: 'SEXUAL',
    detail: '불쾌한 사진 요구를 계속 했습니다.',
    evidence: [
      msg('e4', 'r-012', 'm-014', 60 * 9, '사진 더 보내 줄 수 있어요?'),
      msg('e5', 'r-012', 'm-003', 60 * 9 - 1, '그런 건 싫어요'),
      msg('e6', 'r-012', 'm-014', 60 * 9 - 2, '[부적절한 표현 — 예시라 가림]'),
    ],
    createdAt: ago(60 * 8),
    status: 'PENDING',
  },
  {
    id: 'rp-003',
    reporterId: 'm-005',
    targetId: user2.id,
    roomId: 'r-013',
    reason: 'ETC',
    detail: '답장을 너무 늦게 해요.',
    evidence: [msg('e7', 'r-013', 'm-005', 60 * 30, '바쁘세요?')],
    createdAt: ago(60 * 28),
    status: 'PENDING',
  },
  {
    id: 'rp-004',
    reporterId: 'm-012',
    targetId: 'm-014',
    reason: 'IMPERSONATION',
    detail: '연예인 사진을 프로필로 쓰고 있어요.',
    evidence: [],
    createdAt: ago(60 * 50),
    status: 'RESOLVED',
    action: 'BAN',
    memo: '같은 회원 신고 4건 · 사칭 확인 → 영구 정지',
    handledBy: '운영자',
    handledAt: ago(60 * 46),
  },
  {
    id: 'rp-005',
    reporterId: 'm-002',
    targetId: 'm-008',
    roomId: 'r-014',
    reason: 'ABUSE',
    detail: '욕설을 했어요.',
    evidence: [msg('e8', 'r-014', 'm-008', 60 * 80, '[욕설 — 예시라 가림]')],
    createdAt: ago(60 * 78),
    status: 'RESOLVED',
    action: 'SUSPEND_7',
    memo: '욕설 확인 · 첫 위반 아님 → 7일 정지',
    handledBy: '운영자',
    handledAt: ago(60 * 70),
  },
  {
    id: 'rp-006',
    reporterId: 'm-009',
    targetId: 'm-004',
    reason: 'MINOR',
    detail: '미성년자 같아요.',
    evidence: [],
    createdAt: ago(60 * 100),
    status: 'DISMISSED',
    action: 'NONE',
    memo: '가입 정보 확인 — 만 29세, 위반 없음',
    handledBy: '운영자',
    handledAt: ago(60 * 96),
  },
];

export const MOCK_SANCTIONS: Sanction[] = [
  { id: 's-001', memberId: 'm-014', level: 'BAN', reason: '사칭 · 반복 신고', reportId: 'rp-004', createdAt: ago(60 * 46), by: '운영자' },
  { id: 's-002', memberId: 'm-008', level: 'SUSPEND_7', reason: '욕설', reportId: 'rp-005', createdAt: ago(60 * 70), until: ago(-60 * 24 * 4), by: '운영자' },
];

/** 대시보드 — 최근 14일 (예시) */
export const MOCK_DAILY_STATS = Array.from({ length: 14 }, (_, i) => {
  const d = new Date(new Date(MOCK_NOW).getTime() - (13 - i) * 86_400_000);
  const wave = Math.sin(i / 2) * 6;
  return {
    date: `${d.getMonth() + 1}/${d.getDate()}`,
    signups: Math.round(28 + i * 2.2 + wave),
    matches: Math.round(60 + i * 4.5 + wave * 2),
    messages: Math.round(900 + i * 70 + wave * 30),
    reports: Math.max(0, Math.round(3 + Math.cos(i) * 2)),
  };
});

export function memberById(id: string): Member | undefined {
  return MOCK_MEMBERS.find((m) => m.id === id);
}

/* ---------- 공지사항 · 자주 묻는 질문 (고객센터) ---------- */
export interface Notice {
  id: string;
  tag: '공지' | '이벤트' | '업데이트' | '점검';
  title: string;
  body: string;
  at: string;
  pinned?: boolean;
}

export const MOCK_NOTICES: Notice[] = [
  { id: 'nt-004', tag: '공지', pinned: true, title: '안전한 만남을 위한 이용 수칙', at: ago(60 * 24 * 1), body: '첫 만남은 사람이 많은 공개된 장소에서 해 주세요.\n연락처 · 계좌 · 메신저 아이디는 대화에서 자동으로 가려져요.\n불편한 상대는 대화방 ⋯ 메뉴에서 바로 신고 · 차단할 수 있어요.' },
  { id: 'nt-003', tag: '이벤트', title: '연말 이벤트 — 하트 30개 충전 시 5개 더', at: ago(60 * 24 * 2), body: '12월 31일까지 하트 30개 이상 충전하면 하트 5개를 더 드려요.\n(예시 공지 — 프로토타입에서는 실제로 지급되지 않아요)' },
  { id: 'nt-002', tag: '업데이트', title: '첫인상 평가가 생겼어요', at: ago(60 * 24 * 5), body: '가입 후 48시간 동안 이성 회원들이 사진을 보고 1~5점으로 평가해요.\n평균 점수가 비슷한 분들을 먼저 소개해 드려요. 준 점수와 받은 점수는 상대에게 보이지 않아요.' },
  { id: 'nt-001', tag: '점검', title: '12월 28일(일) 새벽 2시~4시 서버 점검', at: ago(60 * 24 * 7), body: '점검 시간에는 대화 · 탐색을 이용할 수 없어요. 이용에 불편을 드려 죄송해요.' },
];

export const FAQS: { q: string; a: string }[] = [
  { q: '하트를 눌렀는데 왜 바로 대화가 안 되나요?', a: '하트는 좋아요 요청이에요. 상대가 OK를 눌러야 대화방이 열려요. 보낸 좋아요는 「좋아요 › 보낸」에서 볼 수 있어요.' },
  { q: '매칭이 안 돼요.', a: '사진 3장 이상 · 자기소개 20자 이상을 채워야 매칭돼요. 가입 후 48시간은 첫인상 평가 기간이라 탐색이 잠겨 있어요.' },
  { q: '무료 하트 · 랜덤은 언제 다시 생기나요?', a: '매일 자정에 다시 채워져요. 더 쓰고 싶으면 「충전」에서 개수로 살 수 있어요 (구독 아님).' },
  { q: '전화번호를 보냈는데 가려졌어요.', a: '안전을 위해 연락처 · 계좌 · 메신저 아이디는 대화에서 막히거나 가려져요. 충분히 대화한 뒤 직접 만나 교환해 주세요.' },
  { q: '내 첫인상 점수는 누가 볼 수 있나요?', a: '나만 볼 수 있어요. 다른 회원에게는 보이지 않고, 비슷한 점수끼리 소개하는 데만 써요.' },
];

export const INQUIRY_CATEGORIES = ['계정 · 로그인', '매칭 · 탐색', '결제 · 충전', '신고 · 안전', '기타'] as const;
export type InquiryCategory = (typeof INQUIRY_CATEGORIES)[number];
