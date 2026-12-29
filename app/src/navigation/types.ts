/** 화면 이름 · 넘기는 값 */
import type { AuthProvider } from '@shared/constants';
import type { NavigatorScreenParams } from '@react-navigation/native';

export type ExploreMode = 'nearby' | 'random';

export type TabParams = {
  Home: undefined;
  Explore: { mode?: ExploreMode } | undefined;
  Chats: undefined;
  My: undefined;
};

export type RootParams = {
  Login: undefined;
  Onboarding: { provider: AuthProvider } | undefined;
  Main: NavigatorScreenParams<TabParams> | undefined;
  ChatRoom: { roomId: string };
  Profile: { memberId: string };
  Report: { targetId: string; roomId?: string };
  EditProfile: undefined;
  Likes: undefined;
  Shop: undefined;
  Rate: undefined;
  Notifications: undefined;
  Notice: { id?: string } | undefined;
  Support: { tab?: 'faq' | 'ask' | 'mine' } | undefined;
  /** 이용 정지 (정지 · 영구 정지 회원은 이 화면만) */
  Suspended: undefined;
};
