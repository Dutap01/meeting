import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
// 디자인은 assets 에서 정의한다 — common.css(토큰 · 초기화) → main.css(컴포넌트 mt-*) · icons.js(아이콘) · mt.js(토스트 · 확인 창)
//   src 는 이 클래스 · 토큰만 쓰고, 화면에만 필요한 배치가 생기면 src/styles/{화면}.css 에 둔다
import '@assets/css/common.css';
import '@assets/css/main.css';
import '@assets/js/icons.js';
import '@assets/js/mt.js';
import { router } from '@/router';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
