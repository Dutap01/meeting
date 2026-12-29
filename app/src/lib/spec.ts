/**
 * 화면명세서용 바로 열기 — 웹 주소 ?spec=화면이름 (&as=user1 &roomId= &memberId= &mode= &tab= &id=)
 * 화면명세서의 기기 안(iframe)에서 각 화면을 실제로 동작하는 상태로 띄운다.
 * spec 이 없으면 아무것도 하지 않는다 (평소처럼 로그인부터). 예시 계정만 고를 수 있다 (예시 전용).
 */
import { Platform } from 'react-native';
import { DEMO_ACCOUNTS } from '@shared/mocks';

const TABS = ['Home', 'Explore', 'Chats', 'My'];
const PARAM_KEYS = ['roomId', 'memberId', 'targetId', 'mode', 'tab', 'id'];

function read() {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  const q = new URLSearchParams(window.location.search);
  const screen = q.get('spec');
  if (!screen) return null;
  const acc = DEMO_ACCOUNTS.find((a) => a.role === 'USER' && a.loginId === q.get('as'));
  const params: Record<string, string> = {};
  PARAM_KEYS.forEach((k) => { const v = q.get(k); if (v) params[k] = v; });
  const p = Object.keys(params).length ? params : undefined;
  if (!acc) {
    // 로그인 전 화면 — Login · Onboarding
    return { memberId: null, state: { routes: screen === 'Login' ? [{ name: 'Login' }] : [{ name: 'Login' }, { name: screen, params: p }] } };
  }
  // 이용 정지 화면 미리보기 (화면명세서) — 정지 안 된 계정이어도 이 화면만
  if (screen === 'Suspended') return { memberId: acc.memberId, state: { routes: [{ name: 'Suspended' }] }, preview: 'Suspended' as const };
  const state = TABS.includes(screen)
    ? { routes: [{ name: 'Main', state: { routes: [{ name: screen, params: p }] } }] }
    : { routes: [{ name: 'Main' }, { name: screen, params: p }] };
  return { memberId: acc.memberId, state };
}

export const specLaunch = read();
