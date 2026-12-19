import { useMemo, useState } from 'react';
import { useJournal } from '../context/JournalContext';
import {
  formatMonthYear,
  fromDateKey,
  getMonthGrid,
  todayKey,
  weekdayLong,
  weekdayShort,
} from '../lib/dates';
import { getDaySummary, isDayEmpty } from '../lib/journal';
import { RATINGS, ratingClass, ratingInfo } from '../lib/ratings';
import { computeMonthStats } from '../lib/stats';
import { DayModal } from '../components/DayModal';
import { Icon } from '../components/Icons';

interface CalendarViewProps {
  onOpenSettings?: () => void;
}

export function CalendarView({ onOpenSettings }: CalendarViewProps) {
  const { days, entriesByDate, photosByDate } = useJournal();
  const now = new Date();
  const [cursor, setCursor] = useState({ year: now.getFullYear(), month: now.getMonth() });
  const [selected, setSelected] = useState<string | null>(null);
  const today = todayKey();

  const weeks = useMemo(() => getMonthGrid(cursor.year, cursor.month), [cursor]);
  const monthStats = useMemo(
    () => computeMonthStats(days, entriesByDate, cursor.year, cursor.month),
    [days, entriesByDate, cursor],
  );

  const move = (delta: number) => {
    setCursor((prev) => {
      const d = new Date(prev.year, prev.month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  };

  const goToday = () => {
    const d = new Date();
    setCursor({ year: d.getFullYear(), month: d.getMonth() });
  };

  const avgInfo = monthStats.average != null ? ratingInfo(Math.round(monthStats.average)) : null;
  const isCurrentMonth = cursor.year === now.getFullYear() && cursor.month === now.getMonth();

  return (
    <div className="view">
      <header className="view-head">
        <div>
          <p className="eyebrow">De un vistazo</p>
          <h1>Calendario</h1>
        </div>
        <span className="muted small-text">Pulsa un día para abrirlo</span>
      </header>

      <section className="card calendar-card">
        <div className="calendar-nav">
          <div className="calendar-nav-left">
            <button
              type="button"
              className="icon-btn"
              onClick={() => move(-1)}
              aria-label="Mes anterior"
            >
              <Icon name="chevronLeft" size={20} />
            </button>
          </div>
          <h2 className="calendar-month">{formatMonthYear(cursor.year, cursor.month)}</h2>
          <div className="calendar-nav-right">
            {!isCurrentMonth && (
              <button type="button" className="btn ghost small" onClick={goToday}>
                Hoy
              </button>
            )}
            <button
              type="button"
              className="icon-btn"
              onClick={() => move(1)}
              aria-label="Mes siguiente"
            >
              <Icon name="chevronRight" size={20} />
            </button>
          </div>
        </div>

        <div className="month-stats" aria-label="Resumen del mes">
          <div className="month-stat">
            <span className="month-stat-value">
              {monthStats.average != null ? `${avgInfo?.emoji ?? ''} ${monthStats.average.toFixed(1)}` : '—'}
            </span>
            <span className="month-stat-label">Media del mes</span>
          </div>
          <div className="month-stat">
            <span className="month-stat-value">{monthStats.rated}</span>
            <span className="month-stat-label">
              {monthStats.rated === 1 ? 'día valorado' : 'días valorados'}
            </span>
          </div>
          <div className="month-stat">
            <span className="month-stat-value">{monthStats.entries}</span>
            <span className="month-stat-label">
              {monthStats.entries === 1 ? 'entrada' : 'entradas'}
            </span>
          </div>
          <div className="month-stat">
            <span className="month-stat-value">{monthStats.audios}</span>
            <span className="month-stat-label">{monthStats.audios === 1 ? 'audio' : 'audios'}</span>
          </div>
        </div>

        <div className="calendar-grid" role="group" aria-label={formatMonthYear(cursor.year, cursor.month)}>
          {Array.from({ length: 7 }, (_, i) => (
            <div key={i} className="cal-weekday" aria-hidden="true" title={weekdayLong(i)}>
              {weekdayShort(i)}
            </div>
          ))}
          {weeks.flat().map((cell) => {
            if (!cell.inMonth) {
              return <div key={cell.key} className="cal-cell outside" aria-hidden="true" />;
            }
            const day = days[cell.key];
            const list = entriesByDate[cell.key] ?? [];
            const photoList = photosByDate[cell.key] ?? [];
            const rating = day?.rating ?? null;
            const info = ratingInfo(rating);
            const summary = getDaySummary(day, list, 70);
            const fullSummary = getDaySummary(day, list, 260);
            const goodThing = day?.goodThing?.trim() ?? '';
            const hasEntries = list.length > 0;
            const active = !isDayEmpty(day, list, photoList.length);
            const tooltip = [
              new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }).format(
                fromDateKey(cell.key),
              ),
              info ? info.label : 'Sin valorar',
              fullSummary,
              goodThing && goodThing !== fullSummary ? `Algo bueno: ${goodThing}` : '',
              photoList.length > 0
                ? `${photoList.length} ${photoList.length === 1 ? 'foto' : 'fotos'}`
                : '',
            ]
              .filter(Boolean)
              .join(' · ');

            return (
              <button
                key={cell.key}
                type="button"
                className={`cal-cell ${ratingClass(rating)}${cell.key === today ? ' today' : ''}${
                  active ? ' has-content' : ''
                }${hasEntries ? ' has-entries' : ''}`}
                onClick={() => setSelected(cell.key)}
                title={tooltip}
                aria-label={tooltip}
              >
                <span className="cal-top">
                  <span className="cal-num">{cell.day}</span>
                  {info && (
                    <span className="cal-emoji" aria-hidden="true">
                      {info.emoji}
                    </span>
                  )}
                </span>
                {summary && <span className="cal-summary">{summary}</span>}
                {(hasEntries || photoList.length > 0) && (
                  <span className="cal-dots" aria-hidden="true">
                    {list.slice(0, 5).map((e) => (
                      <span key={e.id} className={`cal-dot ${e.type}`} />
                    ))}
                    {photoList.slice(0, 3).map((p) => (
                      <span key={p.id} className="cal-dot photo" />
                    ))}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="calendar-legend" aria-label="Leyenda de colores">
          {RATINGS.map((r) => (
            <span key={r.value} className="legend-item">
              <span className={`legend-swatch ${ratingClass(r.value)}`} />
              {r.emoji} {r.short}
            </span>
          ))}
          <span className="legend-item">
            <span className="legend-swatch rating-none" />
            Sin valorar
          </span>
          <span className="legend-note">Los puntos indican notas, audios y fotos.</span>
        </div>
      </section>

      {selected && (
        <DayModal date={selected} onClose={() => setSelected(null)} onOpenSettings={onOpenSettings} />
      )}
    </div>
  );
}
