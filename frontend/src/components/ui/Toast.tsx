/** 짧은 알림 — 조치 완료 등 */
import { create } from 'zustand';

export const useToast = create<{ msg: string | null; show: (m: string) => void }>((set) => ({
  msg: null,
  show: (msg) => {
    set({ msg });
    window.setTimeout(() => set({ msg: null }), 2200);
  },
}));

export function Toast() {
  const msg = useToast((s) => s.msg);
  return msg ? <div className="mt-toast" role="status">{msg}</div> : null;
}
