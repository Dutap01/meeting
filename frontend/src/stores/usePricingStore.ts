/**
 * 요금 설정 (관리자) — shared/pricing 의 PRICING_STORAGE_KEY 에 저장한다.
 * 같은 주소에서 도는 앱(Expo 웹)이 읽어 충전 화면 상품 · 매일 무료 사용량에 쓴다. 본 개발에서는 /api 로 저장.
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DEFAULT_PRICING, PRICING_STORAGE_KEY, type PricingSettings } from '@shared/pricing';

interface PricingState extends PricingSettings {
  save: (next: PricingSettings) => void;
  resetPricing: () => void;
}

export const usePricingStore = create<PricingState>()(
  persist(
    (set) => ({
      ...DEFAULT_PRICING,
      save: (next) => set({ free: next.free, packs: next.packs }),
      resetPricing: () => set({ free: { ...DEFAULT_PRICING.free }, packs: DEFAULT_PRICING.packs.map((p) => ({ ...p })) }),
    }),
    { name: PRICING_STORAGE_KEY, partialize: (s) => ({ free: s.free, packs: s.packs }) },
  ),
);
