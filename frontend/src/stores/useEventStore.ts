/**
 * 이벤트 관리 (관리자) — shared/events 의 EVENTS_STORAGE_KEY 에 저장한다.
 * 같은 주소에서 도는 앱(Expo 웹) 홈 맨 위 슬라이드가 읽는다. 본 개발에서는 /api/admin/events 로 저장.
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DEFAULT_EVENTS, EVENTS_STORAGE_KEY, type EventBanner } from '@shared/events';

interface EventState {
  events: EventBanner[];
  upsert: (e: EventBanner) => void;
  remove: (id: string) => void;
  toggle: (id: string) => void;
  move: (id: string, dir: -1 | 1) => void;
  resetEvents: () => void;
}

export const useEventStore = create<EventState>()(
  persist(
    (set) => ({
      events: DEFAULT_EVENTS,
      upsert: (e) => set((s) => ({ events: s.events.some((x) => x.id === e.id) ? s.events.map((x) => (x.id === e.id ? e : x)) : [...s.events, e] })),
      remove: (id) => set((s) => ({ events: s.events.filter((x) => x.id !== id) })),
      toggle: (id) => set((s) => ({ events: s.events.map((x) => (x.id === id ? { ...x, active: !x.active } : x)) })),
      move: (id, dir) => set((s) => {
        const i = s.events.findIndex((x) => x.id === id), j = i + dir;
        if (i < 0 || j < 0 || j >= s.events.length) return {};
        const list = [...s.events];
        [list[i], list[j]] = [list[j], list[i]];
        return { events: list };
      }),
      resetEvents: () => set({ events: DEFAULT_EVENTS.map((e) => ({ ...e })) }),
    }),
    { name: EVENTS_STORAGE_KEY, partialize: (s) => ({ events: s.events }) },
  ),
);
