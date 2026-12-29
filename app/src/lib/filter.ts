/**
 * 금지어 설정 읽기 — 관리자 웹이 저장한 설정(shared/filter)을 웹에서는 localStorage 로 바로 읽고,
 * 관리자가 바꾸면 storage 이벤트로 다시 읽는다. 앱(폰)에서는 기본값 — 본 개발에서는 서버가 내려 준다.
 */
import { useEffect, useState } from 'react';
import { DEFAULT_FILTER, FILTER_STORAGE_KEY, readFilterFromStorage, type FilterSettings } from '@shared/filter';
import { isWeb, onExternalChange } from './storage';

export function useFilterSettings(): FilterSettings {
  const [s, setS] = useState<FilterSettings>(() => (isWeb ? readFilterFromStorage() : DEFAULT_FILTER));
  useEffect(() => onExternalChange(FILTER_STORAGE_KEY, () => setS(readFilterFromStorage())), []);
  return s;
}
