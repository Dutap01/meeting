/** 막대 + 선 차트 (외부 라이브러리 없이 SVG) — 일별 가입 · 매칭 */
interface Row { date: string; a: number; b: number }

export function BarChart({ rows, aLabel, bLabel }: { rows: Row[]; aLabel: string; bLabel: string }) {
  const W = 640, H = 200, P = 28;
  const max = Math.max(...rows.map((r) => Math.max(r.a, r.b))) * 1.15;
  const step = (W - P * 2) / rows.length;
  const y = (v: number) => H - P - (v / max) * (H - P * 2);
  const line = rows.map((r, i) => `${P + step * i + step / 2},${y(r.b)}`).join(' ');
  return (
    <div>
      <div className="mt-legend">
        <span><i />{aLabel}</span>
        <span><i className="is-line" />{bLabel}</span>
      </div>
      <svg className="mt-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${aLabel} · ${bLabel} 최근 ${rows.length}일`}>
        {[0.25, 0.5, 0.75, 1].map((t) => (
          <line key={t} className="mt-chart__grid" x1={P} x2={W - P} y1={y(max * t)} y2={y(max * t)} />
        ))}
        {rows.map((r, i) => (
          <g key={r.date}>
            <rect x={P + step * i + step * 0.22} y={y(r.a)} width={step * 0.56} height={H - P - y(r.a)} rx={4} className="mt-chart__bar">
              <title>{`${r.date} ${aLabel} ${r.a}`}</title>
            </rect>
            {i % 2 === 0 && (
              <text x={P + step * i + step / 2} y={H - 8} textAnchor="middle" className="mt-chart__axis">{r.date}</text>
            )}
          </g>
        ))}
        <polyline points={line} className="mt-chart__line" />
        {rows.map((r, i) => (
          <circle key={r.date} cx={P + step * i + step / 2} cy={y(r.b)} r={3} className="mt-chart__dot">
            <title>{`${r.date} ${bLabel} ${r.b}`}</title>
          </circle>
        ))}
      </svg>
    </div>
  );
}
