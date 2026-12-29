/**
 * 저장소 — 웹에서는 localStorage(같은 주소의 두 화면이 공유), 앱에서는 AsyncStorage.
 * 웹에서 다른 화면(iframe)이 저장하면 storage 이벤트로 알려 준다 → 데이터 다시 읽기.
 */
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createJSONStorage } from 'zustand/middleware';

export const isWeb = Platform.OS === 'web';

export const appStorage = createJSONStorage(() =>
  isWeb && typeof window !== 'undefined' ? window.localStorage : AsyncStorage,
);

export function onExternalChange(key: string, cb: () => void): () => void {
  if (!isWeb || typeof window === 'undefined') return () => {};
  const handler = (e: StorageEvent) => {
    if (e.key === key) cb();
  };
  window.addEventListener('storage', handler);
  return () => window.removeEventListener('storage', handler);
}

/** 웹 주소의 ?as=user1 — 시연 홈에서 화면마다 로그인 아이디 칸을 미리 채움 (자동 로그인은 하지 않음) */
export function initialLoginFromUrl(): string | null {
  if (!isWeb || typeof window === 'undefined') return null;
  return new URLSearchParams(window.location.search).get('as');
}
