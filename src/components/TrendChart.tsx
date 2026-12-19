import { addDays, fromDateKey } from '../lib/dates';
import { locale, useI18n } from '../lib/i18n';
import { ratingInfo } from '../lib/ratings';
import type { TrendPoint } from '../lib/stats';

interface TrendChartProps {
  points: TrendPoint[];
  rangeDays: number;
  endKey: string;
}

const W = 720;
const H = 250;
const PAD = { left: 40, right: 18, top: 18, bottom: 34 };
const PLOT_W = W - PAD.left - PAD.right;
const PLOT_H = H - PAD.top - PAD.bottom;

const EMOJI_BY_RATING: Record<number, string> = { 1: '😞', 2: '😕', 3: '😐', 4: '🙂', 5: '😄' };

function tickLabel(key: string): string {
  const d = fromDateKey(key);
  const day = d.getDate();
  const month = new Intl.DateTimeFormat(locale(), { month: 'short' }).format(d).replace('.', '');
  return `${day} ${month}`;
}

export function TrendChart({ points, rangeDays, endKey }: TrendChartProps) {
  const { t } = useI18n();
  const xOf = (x: number) => PAD.left + x * PLOT_W;
  const yOf = (rating: number) => PAD.top + ((5 - rating) / 4) * PLOT_H;

  const avg = points.length > 0 ? points.reduce((s, p) => s + p.rating, 0) / points.length : null;
  const coords = points.map((p) => ({ ...p, cx: xOf(p.x), cy: yOf(p.rating) }));

  const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.cx.toFixed(1)} ${c.cy.toFixed(1)}`).join(' ');
  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].cx.toFixed(1)} ${PAD.top + PLOT_H} L ${coords[0].cx.toFixed(1)} ${PAD.top + PLOT_H} Z`
      : '';

  const tickFractions = [0, 0.25, 0.5, 0.75, 1];
  const ticks = tickFractions.map((f) => {
    const key = addDays(endKey, -Math.round(f * (rangeDays - 1)));
    return { key, x: PAD.left + f * PLOT_W, label: tickLabel(key) };
  });

  return (
    <div className="trend-chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t('stats.trend.aria')}>
        <defs>
          <linearGradient id="trend-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" style={{ stopColor: 'var(--accent)', stopOpacity: 0.25 }} />
            <stop offset="100%" style={{ stopColor: 'var(--accent)', stopOpacity: 0.02 }} />
          </linearGradient>
        </defs>

        {[1, 2, 3, 4, 5].map((r) => (
          <g key={r}>
            <line
              x1={PAD.left}
              x2={PAD.left + PLOT_W}
              y1={yOf(r)}
              y2={yOf(r)}
              className="trend-grid"
            />
            <text x={PAD.left - 12} y={yOf(r) + 5} textAnchor="end" className="trend-axis-label">
              {EMOJI_BY_RATING[r]}
            </text>
          </g>
        ))}

        {avg != null && (
          <g>
            <line
              x1={PAD.left}
              x2={PAD.left + PLOT_W}
              y1={yOf(avg)}
              y2={yOf(avg)}
              className="trend-avg-line"
            />
            <text
              x={PAD.left + PLOT_W - 4}
              y={yOf(avg) - 7}
              textAnchor="end"
              className="trend-avg-label"
            >
              {t('stats.trend.avgLabel', { avg: avg.toFixed(1) })}
            </text>
          </g>
        )}

        {areaPath && <path d={areaPath} fill="url(#trend-fill)" />}
        {coords.length > 1 && <path d={linePath} className="trend-line" />}

        {coords.map((c) => {
          const info = ratingInfo(c.rating);
          return (
            <g key={c.key}>
              <circle
                cx={c.cx}
                cy={c.cy}
                r={5.5}
                style={{ fill: `var(--rating-${c.rating})` }}
                className="trend-dot"
              >
                <title>{`${tickLabel(c.key)} · ${info?.label ?? ''}`}</title>
              </circle>
            </g>
          );
        })}

        {ticks.map((tick, i) => (
          <text
            key={tick.key}
            x={tick.x}
            y={H - 10}
            textAnchor={i === 0 ? 'start' : i === ticks.length - 1 ? 'end' : 'middle'}
            className="trend-tick"
          >
            {tick.label}
          </text>
        ))}
      </svg>
      {points.length === 0 && <p className="trend-empty">{t('stats.trend.empty')}</p>}
    </div>
  );
}
