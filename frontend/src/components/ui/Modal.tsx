/** 확인 창 — 제재 · 종료 같은 되돌리기 어려운 조치 전에 띄운다 */
import type { ReactNode } from 'react';

export function Modal({ title, children, onClose, footer }: { title: string; children: ReactNode; onClose: () => void; footer: ReactNode }) {
  return (
    <div className="mt-modal-back" onClick={onClose}>
      <div className="mt-modal mt-card" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <h3>{title}</h3>
        <div>{children}</div>
        <div className="mt-modal__foot">{footer}</div>
      </div>
    </div>
  );
}
