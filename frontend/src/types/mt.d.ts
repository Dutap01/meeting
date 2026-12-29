/* assets/js/icons.js · mt.js 가 window.MT 에 붙이는 것 — React 에서 쓰는 것만 타입을 적는다 */
interface MtApi {
  ic: (name: string, cls?: string) => string;
  icons: string[];
  toast: (text: string, o?: { type?: 'ok' | 'error'; duration?: number }) => HTMLElement;
  confirm: (o: { title?: string; desc?: string; ok?: string; cancel?: string; danger?: boolean }) => Promise<boolean>;
  busy: (btn: HTMLElement, on: boolean) => void;
  init: (root?: ParentNode) => void;
}

interface Window {
  MT: MtApi;
}

declare module '@assets/js/icons.js';
declare module '@assets/js/mt.js';
