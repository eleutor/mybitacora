import { useMemo, useState } from 'react';
import { useJournal } from '../context/JournalContext';
import { formatDuration, todayKey, weekdayLong, weekdayShort } from '../lib/dates';
import { RATINGS, ratingClass, ratingInfo } from '../lib/ratings';
import { computeOverallStats, getTrendPoints } from '../lib/stats';
import { Icon } from '../components/Icons';
import { TrendChart } from '../components/TrendChart';

interface StatsViewProps {
  onGoToday: () => void;
}

const RANGES: { value: number; label: string }[] = [
  { value: 30, label: '30 días' },
  { value: 90, label: '90 días' },
  { value: 365, label: 'Año' },
];

export function StatsView({ onGoToday }: StatsViewProps) {
  const { days, entries, entriesByDate, photos, photosByDate } = useJournal();
  const [range, setRange] = useState(30);
  const today = todayKey();

  const stats = useMemo(
    () => computeOverallStats(days, entriesByDate, entries, photos, photosByDate),
    [days, entries, entriesByDate, photos, photosByDate],
  );
  const points = useMemo(() => getTrendPoints(days, range, today), [days, range, today]);

  const avg = stats.average;
  const avgInfo = avg != null ? ratingInfo(Math.round(avg)) : null;
  const avgClass = avg != null ? ratingClass(Math.round(avg)) : 'rating-none';

  const bestWeekday = useMemo(() => {
    let bestIdx = -1;
    let bestVal = -1;
    stats.weekdayAverages.forEach((v, i) => {
      if (v != null && v > bestVal) {
        bestVal = v;
        bestIdx = i;
      }
    });
    return bestIdx >= 0 ? { idx: bestIdx, avg: bestVal } : null;
  }, [stats.weekdayAverages]);

  if (!stats.hasAnyData) {
    return (
      <div className="view">
        <header className="view-head">
          <div>
            <p className="eyebrow">Con calma</p>
            <h1>Estadísticas</h1>
          </div>
        </header>
        <div className="empty-state card">
          <div className="empty-icon" aria-hidden="true">
            <Icon name="chart" size={32} />
          </div>
          <h2>Aún no hay nada que mirar, y está bien</h2>
          <p className="muted">
            Cuando empieces a guardar tus días, aquí verás con calma cómo te has ido sintiendo. No
            hay prisa ni metas que cumplir.
          </p>
          <button type="button" className="btn primary" onClick={onGoToday}>
            <Icon name="pencil" size={17} />
            Escribir sobre hoy
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="view">
      <header className="view-head">
        <div>
          <p className="eyebrow">Con calma</p>
          <h1>Estadísticas</h1>
        </div>
        <span className="muted small-text">Un vistazo amable a tus días</span>
      </header>

      <section className={`card stats-hero ${avgClass}`}>
        <div className="stats-hero-text">
          <p className="eyebrow">Media de tus días</p>
          <div className="avg-big">
            {avg != null ? avg.toFixed(1) : '—'}
            <span>/ 5</span>
          </div>
          <p className="avg-caption">
            {avgInfo
              ? `${avgInfo.emoji} De media, tus días son «${avgInfo.label.toLowerCase()}».`
              : 'Todavía no has valorado ningún día.'}
          </p>
          <p className="hint">
            {stats.totalRated === 0
              ? 'Valora tus días con las caritas para ver tu media. Sin prisa.'
              : `Calculada sobre ${stats.totalRated} ${
                  stats.totalRated === 1 ? 'día valorado' : 'días valorados'
                }. No es una competición: es solo una brújula.`}
          </p>
        </div>
        <div className="stats-hero-emoji" aria-hidden="true">
          {avgInfo?.emoji ?? '📝'}
        </div>
      </section>

      <div className="stat-tiles">
        <div className="card stat-tile">
          <span className="stat-icon">
            <Icon name="book" size={18} />
          </span>
          <span className="stat-value">{stats.recordedDays}</span>
          <span className="stat-label">Días en tu bitácora</span>
        </div>
        <div className="card stat-tile">
          <span className="stat-icon good">
            <Icon name="sparkles" size={18} />
          </span>
          <span className="stat-value">{stats.goodThingsCount}</span>
          <span className="stat-label">Cosas buenas rescatadas</span>
        </div>
        <div className="card stat-tile">
          <span className="stat-icon">
            <Icon name="pencil" size={18} />
          </span>
          <span className="stat-value">{stats.totalEntries}</span>
          <span className="stat-label">
            {stats.textEntries} notas · {stats.audioEntries} audios
          </span>
        </div>
        <div className="card stat-tile">
          <span className="stat-icon photo">
            <Icon name="image" size={18} />
          </span>
          <span className="stat-value">{stats.photosCount}</span>
          <span className="stat-label">Fotos guardadas</span>
        </div>
        <div className="card stat-tile">
          <span className="stat-icon">
            <Icon name="clock" size={18} />
          </span>
          <span className="stat-value">{formatDuration(stats.totalAudioSeconds)}</span>
          <span className="stat-label">Tiempo hablado con calma</span>
        </div>
      </div>

      <section className="card stats-card">
        <div className="section-head">
          <h3>Cómo has ido sintiendo los días</h3>
          <div className="segmented small" role="group" aria-label="Periodo">
            {RANGES.map((r) => (
              <button
                key={r.value}
                type="button"
                className={`segmented-btn${range === r.value ? ' active' : ''}`}
                aria-pressed={range === r.value}
                onClick={() => setRange(r.value)}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>
        <TrendChart points={points} rangeDays={range} endKey={today} />
      </section>

      <div className="stats-two-col">
        <section className="card stats-card">
          <div className="section-head">
            <h3>Distribución de días</h3>
            <span className="muted small-text">{stats.totalRated} valorados</span>
          </div>
          {stats.totalRated === 0 ? (
            <p className="muted small-text">Aún no has valorado ningún día.</p>
          ) : (
            <div className="dist-list">
              {[...RATINGS].reverse().map((r) => {
                const count = stats.distribution[r.value] ?? 0;
                const pct = stats.totalRated > 0 ? (count / stats.totalRated) * 100 : 0;
                return (
                  <div key={r.value} className={`dist-row ${ratingClass(r.value)}`}>
                    <span className="dist-label">
                      <span aria-hidden="true">{r.emoji}</span> {r.short}
                    </span>
                    <div className="dist-bar">
                      <div
                        className="dist-fill"
                        style={{ width: `${count === 0 ? 0 : Math.max(pct, 3)}%` }}
                      />
                    </div>
                    <span className="dist-count">{count}</span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="card stats-card">
          <div className="section-head">
            <h3>Por día de la semana</h3>
            {bestWeekday && (
              <span className="badge accent">
                Mejor: {weekdayLong(bestWeekday.idx)} ({bestWeekday.avg.toFixed(1)})
              </span>
            )}
          </div>
          {stats.totalRated === 0 ? (
            <p className="muted small-text">
              Valora algunos días y, si quieres, descubre qué días suelen sentarte mejor.
            </p>
          ) : (
            <div
              className="weekday-chart"
              role="img"
              aria-label="Media de valoración por día de la semana"
            >
              {stats.weekdayAverages.map((value, i) => {
                const pct = value != null ? Math.max(6, (value / 5) * 100) : 0;
                return (
                  <div
                    key={i}
                    className={`weekday-col${bestWeekday?.idx === i ? ' best' : ''}`}
                    title={
                      value != null
                        ? `${weekdayLong(i)}: ${value.toFixed(1)} de media (${stats.weekdayCounts[i]} días)`
                        : `${weekdayLong(i)}: sin datos`
                    }
                  >
                    <span className="weekday-value">{value != null ? value.toFixed(1) : '—'}</span>
                    <div className="weekday-track">
                      <div
                        className={`weekday-fill ${value != null ? ratingClass(Math.round(value)) : ''}`}
                        style={{ height: `${pct}%` }}
                      />
                    </div>
                    <span className="weekday-name">{weekdayShort(i)}</span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
