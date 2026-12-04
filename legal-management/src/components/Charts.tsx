// Gráficos ligeros en HTML/SVG, sin dependencias.
import { useState } from 'react';

export function HBars({ rows, format = (n) => String(n), empty = 'Sin datos' }: { rows: { label: string; value: number }[]; format?: (n: number) => string; empty?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (!rows.length) return <div className="muted small">{empty}</div>;
  return (
    <div className="bars" role="table">
      {rows.map((r) => (
        <div className="bar-row" key={r.label} role="row" title={`${r.label}: ${format(r.value)}`}>
          <span className="lbl" role="cell">{r.label}</span>
          <span className="track" role="cell">
            <span className="fill" style={{ width: `${(r.value / max) * 100}%`, display: 'block' }} />
          </span>
          <span className="num" role="cell">{format(r.value)}</span>
        </div>
      ))}
    </div>
  );
}

/** Columnas agrupadas (2 series) por periodo, con tooltip al pasar el cursor. */
export function GroupedColumns({ periods, series, format }: { periods: string[]; series: { name: string; color: string; values: number[] }[]; format: (n: number) => string }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...series.flatMap((s) => s.values));
  const H = 180;
  const W = 640;
  const pad = { l: 8, r: 8, t: 10, b: 26 };
  const gw = (W - pad.l - pad.r) / periods.length;
  const bw = Math.min(22, (gw - 14) / series.length);
  return (
    <div style={{ position: 'relative' }}>
      <div className="legend" style={{ marginBottom: 8 }}>
        {series.map((s) => (
          <span key={s.name}><i style={{ background: s.color }} />{s.name}</span>
        ))}
      </div>
      <svg viewBox={`0 0 ${W} ${H + pad.t + pad.b}`} width="100%" role="img" aria-label={series.map((s) => s.name).join(' y ')} style={{ display: 'block' }}>
        {[0.25, 0.5, 0.75, 1].map((g) => (
          <line key={g} x1={pad.l} x2={W - pad.r} y1={pad.t + H - H * g} y2={pad.t + H - H * g} stroke="#ece8de" strokeWidth={1} />
        ))}
        <line x1={pad.l} x2={W - pad.r} y1={pad.t + H} y2={pad.t + H} stroke="#cfc8b8" />
        {periods.map((p, i) => {
          const gx = pad.l + i * gw;
          const total = series.length * bw + (series.length - 1) * 2;
          return (
            <g key={p} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <rect x={gx} y={pad.t} width={gw} height={H} fill={hover === i ? 'rgba(20,38,56,.04)' : 'transparent'} />
              {series.map((s, j) => {
                const h = (s.values[i] / max) * H;
                const x = gx + (gw - total) / 2 + j * (bw + 2);
                const r = Math.min(4, h);
                return h > 0 ? (
                  <path key={s.name} d={`M${x},${pad.t + H} V${pad.t + H - h + r} q0,-${r} ${r},-${r} h${bw - 2 * r} q${r},0 ${r},${r} V${pad.t + H} Z`} style={{ fill: s.color }} />
                ) : null;
              })}
              <text x={gx + gw / 2} y={pad.t + H + 17} textAnchor="middle" fontSize={11} fill="#66727f">{p}</text>
            </g>
          );
        })}
      </svg>
      {hover !== null && (
        <div className="card" style={{ position: 'absolute', top: 24, left: `${Math.min(70, ((hover + 0.5) / periods.length) * 100)}%`, padding: '8px 12px', fontSize: 12.5, pointerEvents: 'none', whiteSpace: 'nowrap' }}>
          <b>{periods[hover]}</b>
          {series.map((s) => (
            <div key={s.name}><span className="dot" style={{ background: s.color, marginRight: 6 }} />{s.name}: <b>{format(s.values[hover])}</b></div>
          ))}
        </div>
      )}
    </div>
  );
}
