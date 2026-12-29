/**
 * 앱 시작 — 백엔드 없이 예시 데이터로 도는 프로토타입.
 * 처음엔 하트 로딩(저장된 데이터 읽는 중) → 들어오면 늘 로그인 화면부터 — 시연 홈의 ?as=user1 · ?as=user2 는 아이디 칸만 미리 채운다 (LoginScreen).
 */
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import RootNavigator from '@/navigation/RootNavigator';
import { Toast } from '@/components/ui/Toast';
import { HeartLoaderScreen } from '@/components/ui/HeartLoader';
import { useData } from '@/stores/useDataStore';

/** 저장된 데이터를 다 읽을 때까지 하트 로딩 (너무 깜빡이지 않게 최소 0.9초) */
function useBoot() {
  const [hydrated, setHydrated] = useState(() => useData.persist.hasHydrated());
  const [minDone, setMinDone] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setMinDone(true), 900);
    const off = useData.persist.onFinishHydration(() => setHydrated(true));
    if (useData.persist.hasHydrated()) setHydrated(true);
    return () => { clearTimeout(t); off(); };
  }, []);
  return hydrated && minDone;
}

export default function App() {
  const ready = useBoot();
  return (
    <SafeAreaProvider>
      <View style={{ flex: 1 }}>
        <StatusBar style="dark" />
        {ready ? <RootNavigator /> : <HeartLoaderScreen label="미팅을 여는 중…" />}
        <Toast />
      </View>
    </SafeAreaProvider>
  );
}
