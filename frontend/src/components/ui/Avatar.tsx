/** 프로필 사진 자리 — 실제 사진 대신 그라데이션 + 글자 (예시 데이터) */
import type { Photo } from '@shared/types';

export function Avatar({ photo, size = 36 }: { photo?: Photo; size?: number }) {
  const [a, b] = photo?.colors ?? ['#ddd', '#bbb'];
  return (
    <span className="mt-avatar" style={{ width: size, height: size, fontSize: size * 0.42, background: `linear-gradient(135deg, ${a}, ${b})` }}>
      {photo?.label ?? '?'}
    </span>
  );
}

export function PhotoTile({ photo, main }: { photo: Photo; main?: boolean }) {
  const [a, b] = photo.colors;
  return (
    <div className={`mt-photo${main ? ' is-main' : ''}`} style={{ background: `linear-gradient(160deg, ${a}, ${b})` }}>
      {photo.label}
    </div>
  );
}
