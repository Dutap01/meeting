/** 화면 흐름 — 로그인 전: 로그인 · 가입 둘러보기 / 로그인 후: 탭 4개(홈 · 탐색 · 채팅 · 내 정보) + 대화방 · 프로필 · 신고 / 정지 회원: 이용 정지 + 고객센터만 */
import { useMemo } from 'react';
import { Text, View } from 'react-native';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSession } from '@/stores/useSessionStore';
import { useData } from '@/stores/useDataStore';
import { color } from '@/theme';
import LoginScreen from '@/screens/auth/LoginScreen';
import OnboardingScreen from '@/screens/onboarding/OnboardingScreen';
import HomeScreen from '@/screens/home/HomeScreen';
import ExploreScreen from '@/screens/explore/ExploreScreen';
import ChatListScreen from '@/screens/chat/ChatListScreen';
import ChatRoomScreen from '@/screens/chat/ChatRoomScreen';
import ReportScreen from '@/screens/chat/ReportScreen';
import ProfileScreen from '@/screens/profile/ProfileScreen';
import MyScreen from '@/screens/my/MyScreen';
import EditProfileScreen from '@/screens/my/EditProfileScreen';
import LikesScreen from '@/screens/likes/LikesScreen';
import ShopScreen from '@/screens/shop/ShopScreen';
import RateScreen from '@/screens/rate/RateScreen';
import NotificationsScreen from '@/screens/notify/NotificationsScreen';
import NoticeScreen from '@/screens/support/NoticeScreen';
import SupportScreen from '@/screens/support/SupportScreen';
import SuspendedScreen from '@/screens/auth/SuspendedScreen';
import { useSanctions, useSanctionSync } from '@/lib/sanctions';
import { effectiveStatus } from '@shared/safety';
import { specLaunch } from '@/lib/spec';
import type { RootParams, TabParams } from './types';
import { Icon, type IconName } from '@/components/ui/Icon';

const Stack = createNativeStackNavigator<RootParams>();
const Tab = createBottomTabNavigator<TabParams>();

const icon = (name: IconName) => ({ focused }: { focused: boolean }) => <Icon name={name} size={24} color={focused ? color.primary : color.textMuted} strokeWidth={focused ? 2.1 : 1.8} />;

function UnreadIcon({ focused }: { focused: boolean }) {
  const me = useSession((s) => s.memberId);
  const messages = useData((s) => s.messages);
  const matches = useData((s) => s.matches);
  const unread = useMemo(() => {
    const rooms = new Set(matches.filter((m) => me && m.memberIds.includes(me) && !(m.status === 'LEFT' && m.leftBy === me)).map((m) => m.id));
    return messages.filter((m) => rooms.has(m.roomId) && m.senderId !== me && m.senderId !== 'system' && !m.read).length;
  }, [messages, matches, me]);
  return (
    <View>
      {icon('chat')({ focused })}
      {unread > 0 && (
        <Text style={{ position: 'absolute', top: -4, right: -12, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: color.primary, color: '#fff', fontSize: 11, fontWeight: '800', textAlign: 'center', lineHeight: 18, paddingHorizontal: 4, overflow: 'hidden' }}>{unread}</Text>
      )}
    </View>
  );
}

function Tabs() {
  return (
    <Tab.Navigator screenOptions={{ headerShown: false, tabBarActiveTintColor: color.primary, tabBarInactiveTintColor: color.textMuted, tabBarStyle: { borderTopColor: color.line, height: 64, paddingTop: 6 }, tabBarLabelStyle: { fontSize: 11, fontWeight: '600' } }}>
      <Tab.Screen name="Home" component={HomeScreen} options={{ title: '홈', tabBarIcon: icon('home') }} />
      <Tab.Screen name="Explore" component={ExploreScreen} options={{ title: '탐색', tabBarIcon: icon('compass') }} />
      <Tab.Screen name="Chats" component={ChatListScreen} options={{ title: '채팅', tabBarIcon: (p) => <UnreadIcon {...p} /> }} />
      <Tab.Screen name="My" component={MyScreen} options={{ title: '내 정보', tabBarIcon: icon('user') }} />
    </Tab.Navigator>
  );
}

const theme = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: color.bg, primary: color.primary } };

export default function RootNavigator() {
  const me = useSession((s) => s.memberId);
  useSanctionSync();
  const snap = useSanctions((s) => s.snap);
  const base = useData((s) => (me ? s.members.find((m) => m.id === me)?.status : undefined));
  const status = me && base ? effectiveStatus(base, snap?.members[me]) : 'ACTIVE';
  const blocked = status === 'SUSPENDED' || status === 'BANNED' || specLaunch?.preview === 'Suspended';
  return (
    <NavigationContainer theme={theme} initialState={specLaunch?.state as never}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {me && blocked ? (
          <>
            <Stack.Screen name="Suspended" component={SuspendedScreen} />
            {status === 'SUSPENDED' && <Stack.Screen name="Support" component={SupportScreen} />}
          </>
        ) : me ? (
          <>
            <Stack.Screen name="Main" component={Tabs} />
            <Stack.Screen name="ChatRoom" component={ChatRoomScreen} />
            <Stack.Screen name="Profile" component={ProfileScreen} />
            <Stack.Screen name="Report" component={ReportScreen} options={{ presentation: 'modal' }} />
            <Stack.Screen name="EditProfile" component={EditProfileScreen} />
            <Stack.Screen name="Likes" component={LikesScreen} />
            <Stack.Screen name="Shop" component={ShopScreen} />
            <Stack.Screen name="Rate" component={RateScreen} />
            <Stack.Screen name="Notifications" component={NotificationsScreen} />
            <Stack.Screen name="Notice" component={NoticeScreen} />
            <Stack.Screen name="Support" component={SupportScreen} />
          </>
        ) : (
          <>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Onboarding" component={OnboardingScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
