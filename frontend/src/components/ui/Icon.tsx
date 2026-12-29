/** 아이콘 — assets/js/icons.js 스프라이트를 쓴다 (모양 · 굵기는 main.css 의 .mt-ic) */
export function Icon({ name, className = '' }: { name: string; className?: string }) {
  return (
    <svg className={`mt-ic ${className}`} aria-hidden="true">
      <use href={`#i-${name}`} />
    </svg>
  );
}
