/**
 * 선 아이콘 — 앱 화면의 이모지 대신 쓴다 (관리자 웹 assets/js/icons.js 와 같은 24×24 선 스타일)
 *   <Icon name="bell" size={22} color={color.text} />   fill 을 주면 속을 채운다 (예: 하트)
 * 새 아이콘은 아래 PATHS 에 24×24 기준 path 로 더한다
 */
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { color as palette } from '@/theme';

type Shape = { d?: string; c?: [number, number, number]; r?: [number, number, number, number, number]; dot?: boolean };

const P = (d: string): Shape => ({ d });
const C = (cx: number, cy: number, r: number, dot = false): Shape => ({ c: [cx, cy, r], dot });
const R = (x: number, y: number, w: number, h: number, rx: number): Shape => ({ r: [x, y, w, h, rx] });

const PATHS = {
  home: [P('M3.5 10.5 12 3.5l8.5 7'), P('M5.5 9v11h13V9'), P('M10 20v-5.5h4V20')],
  compass: [C(12, 12, 9), P('M15.5 8.5l-2 5-5 2 2-5z')],
  chat: [P('M20 11.5a8 8 0 0 1-11.7 7.1L4 19.8l1.2-4A8 8 0 1 1 20 11.5z')],
  user: [C(12, 8, 4), P('M4.5 20.5c.9-3.8 3.9-5.8 7.5-5.8s6.6 2 7.5 5.8')],
  bell: [P('M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15z'), P('M10 20.5h4')],
  pin: [P('M12 21s-7-6.1-7-11.4a7 7 0 0 1 14 0C19 14.9 12 21 12 21z'), C(12, 9.6, 2.5)],
  dice: [R(3.5, 3.5, 17, 17, 4), C(8.5, 8.5, 1.3, true), C(15.5, 8.5, 1.3, true), C(12, 12, 1.3, true), C(8.5, 15.5, 1.3, true), C(15.5, 15.5, 1.3, true)],
  heart: [P('M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z')],
  shield: [P('M12 3 4.5 6v5.5c0 4.6 3.2 8.3 7.5 9.5 4.3-1.2 7.5-4.9 7.5-9.5V6z'), P('M9 12l2 2 4-4')],
  star: [P('M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z')],
  lock: [R(5, 10.5, 14, 10, 2), P('M8 10.5V7.5a4 4 0 0 1 8 0v3')],
  key: [C(8, 15, 4), P('M11 12l9-9'), P('M17 6l2.5 2.5'), P('M14.5 8.5l2 2')],
  megaphone: [P('M4 9.5v5h3l8.5 4.5V5L7 9.5z'), P('M18.5 9a4 4 0 0 1 0 6')],
  help: [C(12, 12, 9), P('M9.6 9.4a2.5 2.5 0 1 1 3.4 2.4c-.7.3-1 .9-1 1.7'), P('M12 16.8v.2')],
  headset: [P('M4.5 14v-2a7.5 7.5 0 0 1 15 0v2'), R(3.5, 13.5, 4, 6, 1.5), R(16.5, 13.5, 4, 6, 1.5), P('M18.5 19.5c0 1-1.5 1.5-4 1.5')],
  file: [P('M6 3h8l4 4v14H6z'), P('M14 3v4h4'), P('M9 12h6'), P('M9 16h6')],
  camera: [P('M4 8h3l2-2.5h6L17 8h3v11H4z'), C(12, 13, 3.5)],
  video: [R(3, 6, 12, 12, 2), P('M15 10.5 21 7v10l-6-3.5')],
  alert: [P('M12 3.5 2.5 20h19z'), P('M12 10v4.5'), P('M12 17.3v.2')],
  flag: [P('M5 21V4'), P('M5 4h12l-2.5 4 2.5 4H5')],
  ban: [C(12, 12, 9), P('M5.6 5.6l12.8 12.8')],
  check: [P('M5 12.5l4.5 4.5L19 7.5')],
  x: [P('M6 6l12 12'), P('M18 6 6 18')],
  pencil: [P('M4 20l1-4L16 5l3 3L8 19z'), P('M14 7l3 3')],
  moon: [P('M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z')],
  mail: [R(3, 5.5, 18, 13, 2), P('M3.5 7l8.5 6 8.5-6')],
  sparkle: [P('M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z'), P('M18.5 15.5l.6 1.8 1.9.7-1.9.6-.6 1.9-.7-1.9-1.8-.6 1.8-.7z')],
  hourglass: [P('M7 3h10'), P('M7 21h10'), P('M8 3v3.5l4 5.5 4-5.5V3'), P('M8 21v-3.5l4-5.5 4 5.5V21')],
  phone: [R(7, 3, 10, 18, 2), P('M11 18h2')],
  pin2: [P('M9 3.5h6l-1 5 3 3v1.5H7v-1.5l3-3z'), P('M12 13v7.5')],
  exit: [P('M14 4h5v16h-5'), P('M10 8l-4 4 4 4'), P('M6 12h9')],
  image: [R(3.5, 4.5, 17, 15, 2), C(9, 10, 1.8), P('M4 17l5-4.5 4 3.5 3-2.5 4 3.5')],
} satisfies Record<string, Shape[]>;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 20, color = palette.text, fill, strokeWidth = 1.8 }: { name: IconName; size?: number; color?: string; fill?: string; strokeWidth?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      {PATHS[name].map((s, i) => {
        if (s.d) return <Path key={i} d={s.d} fill={fill ?? 'none'} />;
        if (s.c) return <Circle key={i} cx={s.c[0]} cy={s.c[1]} r={s.c[2]} fill={s.dot ? color : fill ?? 'none'} stroke={s.dot ? 'none' : color} />;
        const [x, y, w, h, rx] = s.r!;
        return <Rect key={i} x={x} y={y} width={w} height={h} rx={rx} fill={fill ?? 'none'} />;
      })}
    </Svg>
  );
}
