/**
 * 요금 설정 읽기 — 관리자 웹이 저장한 설정(shared/pricing). 웹은 localStorage 를 바로 읽고
 * 관리자가 바꾸면 storage 이벤트로 다시 읽는다. 앱(폰)은 기본값 — 본 개발에서는 서버가 내려 준다.
 */
import { useEffect, useState } from 'react';
import { DEFAULT_PRICING, PRICING_STORAGE_KEY, readPricingFromStorage, type PricingSettings } from '@shared/pricing';
import { isWeb, onExternalChange } from './storage';

/** 지금 요금 설정 (스토어 계산용 — 훅이 아님) */
export const getPricing = (): PricingSettings => (isWeb ? readPricingFromStorage() : DEFAULT_PRICING);

export function usePricing(): PricingSettings {
  const [p, setP] = useState<PricingSettings>(getPricing);
  useEffect(() => onExternalChange(PRICING_STORAGE_KEY, () => setP(getPricing())), []);
  return p;
}
