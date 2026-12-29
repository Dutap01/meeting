/**
 * 요금 설정 — 관리자(관리자 웹 › 요금 설정)가 정하고 앱 충전 화면 · 남은 사용량이 읽는다.
 * 프로토타입 : 관리자 설정은 브라우저 localStorage(PRICING_STORAGE_KEY)에 저장되고 같은 주소의 앱이 읽는다.
 * 본 개발 : 서버가 상품 목록을 내려 주고, 실제 가격은 앱스토어 · 구글 플레이 상품과 맞춘다.
 */
import { FREE_DAILY, PACKS, type Pack } from '../constants';

export interface PricedPack extends Pack {
  /** 판매 중 — 끄면 앱 충전 화면에서 빠진다 */
  active: boolean;
}

export interface PricingSettings {
  /** 매일 무료로 주는 사용량 */
  free: { likes: number; random: number };
  packs: PricedPack[];
}

export const PRICING_STORAGE_KEY = 'meeting-pricing-v1';

export const DEFAULT_PRICING: PricingSettings = {
  free: { ...FREE_DAILY },
  packs: PACKS.map((p) => ({ ...p, active: true })),
};

/** 웹에서 관리자 설정 읽기 (zustand persist 모양 { state }) — 없거나 깨졌으면 기본값 */
export function readPricingFromStorage(): PricingSettings {
  try {
    if (typeof localStorage === 'undefined') return DEFAULT_PRICING;
    const raw = localStorage.getItem(PRICING_STORAGE_KEY);
    const st = raw ? JSON.parse(raw).state : null;
    if (!st || !Array.isArray(st.packs) || !st.free) return DEFAULT_PRICING;
    return { free: st.free, packs: st.packs };
  } catch {
    return DEFAULT_PRICING;
  }
}

/** 1개(회)당 가격 */
export const perUnit = (p: Pick<Pack, 'price' | 'amount'>) => (p.amount > 0 ? Math.round(p.price / p.amount) : 0);
