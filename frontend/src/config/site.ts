/** 사이트 설정 — 메뉴 · 저장 키 */
import { SERVICE_NAME } from '@shared/constants';

export const SITE = {
  name: SERVICE_NAME,
  adminTitle: `${SERVICE_NAME} 관리자`,
  /** 관리자 예시 데이터 저장 키 (브라우저 localStorage) */
  adminStorageKey: 'meeting-admin-v1',
  /** 앱(Expo 웹)이 쓰는 저장 키 — 앱에서 만든 신고를 관리자에서 읽는다 */
  appStorageKey: 'meeting-app-v1',
};

/** 문서 바로가기 — frontend/assets 의 정적 페이지 (새 탭으로 연다) */
export const DOC_LINKS = [
  { href: '/assets/화면명세서.html', label: '화면명세서', icon: 'file' },
  { href: '/assets/스타일가이드.html', label: '스타일가이드', icon: 'palette' },
];

export const ADMIN_MENU = [
  { to: '/admin', label: '대시보드', icon: 'dashboard', end: true },
  { to: '/admin/members', label: '회원 관리', icon: 'users' },
  { to: '/admin/matches', label: '매칭 관리', icon: 'heart' },
  { to: '/admin/reports', label: '신고 처리', icon: 'alert', badge: 'reports' as const },
  { to: '/admin/events', label: '이벤트 관리', icon: 'gift' },
  { to: '/admin/notices', label: '공지사항', icon: 'megaphone' },
  { to: '/admin/inquiries', label: '1:1 문의', icon: 'headset', badge: 'inquiries' as const },
  { to: '/admin/pricing', label: '요금 설정', icon: 'coin' },
  { to: '/admin/filter', label: '금지어 설정', icon: 'shield' },
  { to: '/admin/settings', label: '운영 설정', icon: 'settings' },
];
