/** 디자인 토큰 — docs/05_디자인_컨셉.md A안 「따뜻한 대화」. 원본은 frontend/assets/css/common.css 의 --mt-* (RN 은 CSS 를 못 읽어 같은 값을 여기 둔다 — 바꾸면 둘 다) */
export const color = {
  bg: '#FFF9F6',
  surface: '#FFFFFF',
  surface2: '#FBF5F2',
  line: '#F0E4DE',
  lineStrong: '#E4D3CB',
  text: '#1F1A1C',
  textSub: '#6E6468',
  textMuted: '#A89DA1',
  primary: '#FF6B6B',
  primary2: '#FF9A76',
  primarySoft: '#FFF0EE',
  bubbleMe: '#FF6B6B',
  bubbleYou: '#F4EEEB',
  danger: '#D93838',
  dangerSoft: '#FDECEC',
  success: '#2F9E6E',
  successSoft: '#E8F6EF',
  warning: '#C77A12',
  warningSoft: '#FDF3E2',
  info: '#4A6FD1',
  infoSoft: '#ECF1FD',
  overlay: 'rgba(31,26,28,0.45)',
};

export const grad: [string, string] = [color.primary, color.primary2];

export const radius = { s: 8, m: 12, l: 20, pill: 999 };

export const font = { h1: 24, h2: 18, body: 15, sub: 13, tiny: 11 };

export const shadow = {
  shadowColor: '#1F1A1C',
  shadowOpacity: 0.08,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 4 },
  elevation: 3,
};
