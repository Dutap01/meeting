/**
 * 금지어 설정 (관리자) — shared/filter 의 FILTER_STORAGE_KEY 에 저장한다.
 * 같은 주소에서 도는 앱(Expo 웹)이 이 저장분을 읽어 대화방 보내기 전에 검사한다. 본 개발에서는 /api 로 저장.
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DEFAULT_FILTER, FILTER_STORAGE_KEY, type FilterAction, type FilterRule, type FilterSettings } from '@shared/filter';

const builtins = () => DEFAULT_FILTER.rules.map((r) => ({ ...r }));

interface FilterState extends FilterSettings {
  toggleRule: (id: FilterRule['id']) => void;
  /** 규칙 더하기 (관리자 규칙) */
  addRule: (r: FilterRule) => void;
  /** 규칙 지우기 — 기본 규칙도 지울 수 있다 */
  removeRule: (id: string) => void;
  /** 지운 기본 규칙을 다시 넣는다 (켜짐 · 맨 앞) — 더한 규칙은 그대로 */
  restoreBuiltins: () => void;
  addWord: (w: string) => void;
  removeWord: (w: string) => void;
  setAction: (a: FilterAction) => void;
  resetFilter: () => void;
}

export const useFilterStore = create<FilterState>()(
  persist(
    (set) => ({
      ...DEFAULT_FILTER,
      toggleRule: (id) => set((s) => ({ rules: s.rules.map((r) => (r.id === id ? { ...r, on: !r.on } : r)) })),
      addRule: (r) => set((s) => ({ rules: [...s.rules, r] })),
      removeRule: (id) => set((s) => ({ rules: s.rules.filter((r) => r.id !== id) })),
      restoreBuiltins: () => set((s) => {
        const missing = builtins().filter((b) => !s.rules.some((r) => r.id === b.id));
        return { rules: [...missing, ...s.rules] };
      }),
      addWord: (w) => set((s) => (s.words.includes(w) ? s : { words: [...s.words, w] })),
      removeWord: (w) => set((s) => ({ words: s.words.filter((x) => x !== w) })),
      setAction: (action) => set({ action }),
      resetFilter: () => set({ ...DEFAULT_FILTER, rules: builtins() }),
    }),
    { name: FILTER_STORAGE_KEY, partialize: (s) => ({ rules: s.rules, words: s.words, action: s.action }) },
  ),
);
