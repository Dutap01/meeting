/**
 * 이벤트 배너 읽기 — 관리자 웹이 저장한 것(shared/events). 웹은 localStorage 를 바로 읽고
 * 관리자가 바꾸면 storage 이벤트로 다시 읽는다. 앱(폰)은 기본값 — 본 개발에서는 서버가 내려 준다.
 */
import { useEffect, useState } from 'react';
import { DEFAULT_EVENTS, EVENTS_STORAGE_KEY, liveEvents, readEventsFromStorage, type EventBanner } from '@shared/events';
import { isWeb, onExternalChange } from './storage';

const read = () => liveEvents(isWeb ? readEventsFromStorage() : DEFAULT_EVENTS);

export function useEvents(): EventBanner[] {
  const [list, setList] = useState<EventBanner[]>(read);
  useEffect(() => onExternalChange(EVENTS_STORAGE_KEY, () => setList(read())), []);
  return list;
}
