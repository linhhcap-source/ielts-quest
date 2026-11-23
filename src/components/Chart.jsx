import { useState } from 'react';

// Small SVG line / grouped-bar chart for Writing Task 1 and the dashboard.
// Series colours come from CSS tokens (--series-1..3, validated for light and dark).
const W = 340, H = 210, M = { l: 36, r: 62, t: 12, b: 26 };

function niceMax(v) {
  const p = 10 ** Math.floor(Math.log10(v || 1));
  return [1, 2, 2.5, 5, 10].map((k) => k * p).find((n) => n >= v) || v;
}
const fmt = (v) => (Number.isInteger(v) ? v : v.toFixed(1));

export default function Chart({ chart, compact }) {
  const { kind, x, series, unit, caption } = chart;
  const [hover, setHover] = useState(null); // index on x (line) or {i, s} (bar)
  const max = niceMax(Math.max(...series.flatMap((s) => s.values)));
  const r = kind === 'bar' ? 0 : M.r;
  const iw = W - M.l - r - (kind === 'bar' ? 8 : 0), ih = H - M.t - M.b;
  const y = (v) => M.t + ih - (v / max) * ih;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((k) => k * max);
  const col = (i) => `var(--series-${i + 1})`;

  let plot;
  if (kind === 'line') {
    const xp = (i) => M.l + (i / (x.length - 1)) * iw;
    // End labels, nudged apart so they never overlap
    const ends = series.map((s, si) => ({ si, y: y(s.values.at(-1)) })).sort((a, b) => a.y - b.y);
    for (let k = 1; k < ends.length; k++) if (ends[k].y - ends[k - 1].y < 13) ends[k].y = ends[k - 1].y + 13;
    plot = (
      <>
        {hover != null && <line x1={xp(hover)} x2={xp(hover)} y1={M.t} y2={M.t + ih} className="crosshair" />}
        {series.map((s, si) => (
          <g key={s.name}>
            <polyline points={s.values.map((v, i) => `${xp(i)},${y(v)}`).join(' ')} fill="none" stroke={col(si)} strokeWidth="2" strokeLinejoin="round" />
            {s.values.map((v, i) => <circle key={i} cx={xp(i)} cy={y(v)} r={hover === i ? 5 : 4} fill={col(si)} className="dot" />)}
          </g>
        ))}
        {ends.map(({ si, y: ly }) => (
          <g key={si}>
            <line x1={W - M.r + 6} x2={W - M.r + 14} y1={ly} y2={ly} stroke={col(si)} strokeWidth="2" />
            <text x={W - M.r + 17} y={ly + 4} className="end-label">{series[si].name}</text>
          </g>
        ))}
        {x.map((lab, i) => <text key={lab} x={xp(i)} y={H - 8} textAnchor="middle" className="axis-label">{lab}</text>)}
        {x.map((lab, i) => (
          <rect key={`h${i}`} x={xp(i) - iw / (x.length - 1) / 2} y={M.t} width={iw / (x.length - 1)} height={ih} fill="transparent"
            onPointerEnter={() => setHover(i)} onPointerDown={() => setHover(i)} onPointerLeave={() => setHover(null)} />
        ))}
      </>
    );
  } else {
    const band = iw / x.length, gap = 2, bw = Math.min(22, (band * 0.75 - gap * (series.length - 1)) / series.length);
    const groupW = bw * series.length + gap * (series.length - 1);
    plot = (
      <>
        {x.map((lab, i) => {
          const gx = M.l + i * band + (band - groupW) / 2;
          return (
            <g key={lab}>
              {series.map((s, si) => {
                const v = s.values[i], bx = gx + si * (bw + gap), by = y(v), bh = M.t + ih - by, rr = Math.min(4, bh);
                const on = hover && hover.i === i && hover.s === si;
                return (
                  <path key={si} d={`M${bx},${M.t + ih} V${by + rr} Q${bx},${by} ${bx + rr},${by} H${bx + bw - rr} Q${bx + bw},${by} ${bx + bw},${by + rr} V${M.t + ih} Z`}
                    fill={col(si)} opacity={hover && !on ? 0.55 : 1}
                    onPointerEnter={() => setHover({ i, s: si })} onPointerDown={() => setHover({ i, s: si })} onPointerLeave={() => setHover(null)} />
                );
              })}
              <text x={M.l + i * band + band / 2} y={H - 8} textAnchor="middle" className="axis-label">{lab}</text>
            </g>
          );
        })}
      </>
    );
  }

  const tip = hover == null ? null : kind === 'line'
    ? { title: x[hover], rows: series.map((s, si) => [si, s.name, s.values[hover]]) }
    : { title: x[hover.i], rows: [[hover.s, series[hover.s].name, series[hover.s].values[hover.i]]] };

  return (
    <figure className="chart">
      {!compact && <figcaption>{caption}</figcaption>}
      {series.length > 1 && (
        <div className="legend">{series.map((s, si) => <span key={s.name}><i style={{ background: col(si) }} />{s.name}</span>)}</div>
      )}
      <div className="chart-box">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={caption}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={M.l} x2={W - r - (kind === 'bar' ? 8 : 0)} y1={y(t)} y2={y(t)} className={t === 0 ? 'baseline' : 'grid'} />
              <text x={M.l - 6} y={y(t) + 4} textAnchor="end" className="axis-label">{fmt(t)}</text>
            </g>
          ))}
          {plot}
        </svg>
        {tip && (
          <div className={`tooltip ${(kind === 'line' ? hover : hover.i) < x.length / 2 ? 'right' : ''}`} role="status">
            <b>{tip.title}</b>
            {tip.rows.map(([si, n, v]) => <div key={n}><i style={{ background: col(si) }} />{n} <b>{fmt(v)}</b> {unit}</div>)}
          </div>
        )}
      </div>
      {!compact && (
        <details className="data-table">
          <summary>Show data table</summary>
          <table>
            <thead><tr><th></th>{x.map((l) => <th key={l}>{l}</th>)}</tr></thead>
            <tbody>{series.map((s) => <tr key={s.name}><th>{s.name}</th>{s.values.map((v, i) => <td key={i}>{fmt(v)}</td>)}</tr>)}</tbody>
          </table>
          <p className="muted small">Unit: {unit}. Illustrative data for practice.</p>
        </details>
      )}
    </figure>
  );
}
