import { formatTimeOnly, formatDateTime, formatDayTime } from '../utils.js';

const W = 720;
const H = 280;
const M = { top: 16, right: 16, bottom: 34, left: 52 };

// A hand-drawn SVG line chart. No chart library is needed.
export default function LevelChart({ points, unit, range, title }) {
  if (points.length < 2) return <p className="status">Not enough readings to draw a chart for this period.</p>;

  const t0 = points[0].time;
  const t1 = points[points.length - 1].time;
  let lo = Math.min(...points.map((p) => p.value));
  let hi = Math.max(...points.map((p) => p.value));
  if (range) {
    if (Number.isFinite(range.low)) lo = Math.min(lo, range.low);
    if (Number.isFinite(range.high)) hi = Math.max(hi, range.high);
  }
  const pad = (hi - lo || 1) * 0.08;
  lo -= pad;
  hi += pad;

  const x = (t) => M.left + ((t - t0) / (t1 - t0 || 1)) * (W - M.left - M.right);
  const y = (v) => H - M.bottom - ((v - lo) / (hi - lo)) * (H - M.top - M.bottom);

  const path = points.map((p, i) => `${i ? 'L' : 'M'}${x(p.time).toFixed(1)} ${y(p.value).toFixed(1)}`).join(' ');
  const ticks = [0, 1, 2, 3].map((i) => lo + ((hi - lo) * i) / 3);
  const xTicks = [t0, t0 + (t1 - t0) / 2, t1];
  const last = points[points.length - 1];

  return (
    <figure className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby="chartTitle chartDesc">
        <title id="chartTitle">{title}</title>
        <desc id="chartDesc">
          Line chart from {formatDateTime(new Date(t0).toISOString())} to {formatDateTime(new Date(t1).toISOString())}.
          Latest value {last.value.toFixed(2)} {unit}.
        </desc>
        {range && Number.isFinite(range.low) && Number.isFinite(range.high) && (
          <rect
            x={M.left}
            width={W - M.left - M.right}
            y={y(range.high)}
            height={Math.max(0, y(range.low) - y(range.high))}
            className="chart-band"
          />
        )}
        {ticks.map((v) => (
          <g key={v}>
            <line x1={M.left} x2={W - M.right} y1={y(v)} y2={y(v)} className="chart-grid" />
            <text x={M.left - 8} y={y(v) + 4} textAnchor="end" className="chart-text">{v.toFixed(2)}</text>
          </g>
        ))}
        {xTicks.map((t, i) => (
          <text key={t} x={x(t)} y={H - 10} textAnchor={i === 0 ? 'start' : i === 2 ? 'end' : 'middle'} className="chart-text">
            {t1 - t0 > 36 * 3600 * 1000 ? formatDayTime(new Date(t).toISOString()) : formatTimeOnly(new Date(t).toISOString())}
          </text>
        ))}
        <path d={path} className="chart-line" />
        <circle cx={x(last.time)} cy={y(last.value)} r="4.5" className="chart-dot" />
      </svg>
      <figcaption className="hint">
        {unit ? `Height or flow in ${unit}. ` : ''}
        {range && Number.isFinite(range.low) && Number.isFinite(range.high) ? 'The shaded band is the typical range for this station.' : ''}
      </figcaption>
    </figure>
  );
}
