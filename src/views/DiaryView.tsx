import { useMemo, useState } from 'react';
import { useJournal } from '../context/JournalContext';
import { formatLongDate, formatMonthYear, fromDateKey } from '../lib/dates';
import { collapseWhitespace, getDaySummary, isDayEmpty, truncate } from '../lib/journal';
import { RATINGS, ratingClass, ratingInfo } from '../lib/ratings';
import { DayModal } from '../components/DayModal';
import { Icon } from '../components/Icons';

interface DiaryViewProps {
  onOpenSettings?: () => void;
  onGoToday: () => void;
}

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function DiaryView({ onOpenSettings, onGoToday }: DiaryViewProps) {
  const { days, entriesByDate, photosByDate } = useJournal();
  const [query, setQuery] = useState('');
  const [ratingFilter, setRatingFilter] = useState<number | 'all' | 'none'>('all');
  const [selected, setSelected] = useState<string | null>(null);

  const allDates = useMemo(() => {
    const set = new Set<string>();
    for (const [date, day] of Object.entries(days)) {
      if (!isDayEmpty(day, entriesByDate[date], photosByDate[date]?.length ?? 0)) set.add(date);
    }
    for (const [date, list] of Object.entries(entriesByDate)) {
      if (list.length > 0) set.add(date);
    }
    for (const [date, list] of Object.entries(photosByDate)) {
      if (list.length > 0) set.add(date);
    }
    return [...set].sort((a, b) => (a < b ? 1 : -1));
  }, [days, entriesByDate, photosByDate]);

  const filtered = useMemo(() => {
    const q = normalize(query.trim());
    return allDates.filter((date) => {
      const day = days[date];
      const list = entriesByDate[date] ?? [];
      const photoList = photosByDate[date] ?? [];
      const rating = day?.rating ?? null;
      if (ratingFilter === 'none' && rating != null) return false;
      if (typeof ratingFilter === 'number' && rating !== ratingFilter) return false;
      if (!q) return true;
      const haystack = normalize(
        [
          date,
          formatLongDate(date),
          day?.summary ?? '',
          day?.goodThing ?? '',
          ...list.map((e) => e.text),
          ...photoList.map((p) => p.name),
        ].join(' '),
      );
      return haystack.includes(q);
    });
  }, [allDates, days, entriesByDate, photosByDate, query, ratingFilter]);

  const groups = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const date of filtered) {
      const d = fromDateKey(date);
      const key = `${d.getFullYear()}-${String(d.getMonth()).padStart(2, '0')}`;
      const arr = map.get(key);
      if (arr) arr.push(date);
      else map.set(key, [date]);
    }
    return [...map.entries()].map(([key, dates]) => {
      const [y, m] = key.split('-').map(Number);
      return { key, label: formatMonthYear(y, m), dates };
    });
  }, [filtered]);

  return (
    <div className="view">
      <header className="view-head">
        <div>
          <p className="eyebrow">Tus días</p>
          <h1>Diario</h1>
        </div>
        <span className="muted small-text">
          {allDates.length === 1 ? '1 día guardado' : `${allDates.length} días guardados`}
        </span>
      </header>

      {allDates.length > 0 && (
        <div className="diary-toolbar">
          <div className="search-box">
            <Icon name="search" size={17} />
            <input
              type="search"
              className="search-input"
              placeholder="Buscar en notas, audios, fotos o momentos buenos…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Buscar en el diario"
            />
          </div>
          <div className="chips" role="group" aria-label="Filtrar por valoración">
            <button
              type="button"
              className={`chip${ratingFilter === 'all' ? ' active' : ''}`}
              onClick={() => setRatingFilter('all')}
            >
              Todos
            </button>
            {[...RATINGS].reverse().map((r) => (
              <button
                key={r.value}
                type="button"
                className={`chip ${ratingClass(r.value)}${ratingFilter === r.value ? ' active' : ''}`}
                onClick={() => setRatingFilter(ratingFilter === r.value ? 'all' : r.value)}
                title={r.label}
              >
                <span aria-hidden="true">{r.emoji}</span> {r.short}
              </button>
            ))}
            <button
              type="button"
              className={`chip${ratingFilter === 'none' ? ' active' : ''}`}
              onClick={() => setRatingFilter(ratingFilter === 'none' ? 'all' : 'none')}
            >
              Sin valorar
            </button>
          </div>
        </div>
      )}

      {allDates.length === 0 ? (
        <div className="empty-state card">
          <div className="empty-icon" aria-hidden="true">
            <Icon name="book" size={32} />
          </div>
          <h2>Aquí irán apareciendo tus días</h2>
          <p className="muted">
            No hay prisa. Cuando quieras, escribe o graba cómo ha ido tu día, guarda una foto o
            rescata algo bueno de la jornada.
          </p>
          <button type="button" className="btn primary" onClick={onGoToday}>
            <Icon name="pencil" size={17} />
            Escribir sobre hoy
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-card">
          <Icon name="search" size={24} />
          <p>No hay días que coincidan con tu búsqueda.</p>
          <button
            type="button"
            className="link-btn"
            onClick={() => {
              setQuery('');
              setRatingFilter('all');
            }}
          >
            Limpiar filtros
          </button>
        </div>
      ) : (
        <div className="diary-groups">
          {groups.map((group) => (
            <section key={group.key} className="diary-group">
              <h2 className="group-title">{group.label}</h2>
              <div className="diary-list">
                {group.dates.map((date) => {
                  const day = days[date];
                  const list = entriesByDate[date] ?? [];
                  const photoList = photosByDate[date] ?? [];
                  const rating = day?.rating ?? null;
                  const info = ratingInfo(rating);
                  const summary = getDaySummary(day, list, 180);
                  const good = day?.goodThing?.trim() ?? '';
                  const showGood =
                    !!good && (!!day?.summary?.trim() || list.some((e) => e.text.trim()));
                  const audios = list.filter((e) => e.type === 'audio').length;
                  const notes = list.length - audios;
                  const d = fromDateKey(date);
                  const emptySummaryText =
                    photoList.length > 0
                      ? 'Un día guardado en fotos.'
                      : list.length > 0
                        ? 'Sin resumen. Abre el día para ver lo que guardaste.'
                        : 'Solo la valoración del día.';
                  return (
                    <button
                      key={date}
                      type="button"
                      className={`diary-item ${ratingClass(rating)}`}
                      onClick={() => setSelected(date)}
                    >
                      <div className="diary-date">
                        <span className="diary-daynum">{d.getDate()}</span>
                        <span className="diary-weekday">
                          {new Intl.DateTimeFormat('es-ES', { weekday: 'short' })
                            .format(d)
                            .replace('.', '')}
                        </span>
                      </div>
                      <div className="diary-body">
                        <div className="diary-item-head">
                          <span className="diary-full-date">{formatLongDate(date)}</span>
                          {info ? (
                            <span className={`rating-chip rating-${info.value}`}>
                              {info.emoji} {info.label}
                            </span>
                          ) : (
                            <span className="rating-chip rating-none">Sin valorar</span>
                          )}
                        </div>
                        <p className={`diary-summary${summary ? '' : ' muted'}`}>
                          {summary || emptySummaryText}
                        </p>
                        {showGood && (
                          <p className="diary-good">
                            <Icon name="sparkles" size={13} />
                            <span>
                              {collapseWhitespace(good) === summary
                                ? truncate(good, 140)
                                : `Algo bueno: ${truncate(good, 140)}`}
                            </span>
                          </p>
                        )}
                        <div className="diary-meta">
                          {notes > 0 && (
                            <span className="pill">
                              <Icon name="pencil" size={12} /> {notes}
                            </span>
                          )}
                          {audios > 0 && (
                            <span className="pill">
                              <Icon name="mic" size={12} /> {audios}
                            </span>
                          )}
                          {photoList.length > 0 && (
                            <span className="pill">
                              <Icon name="image" size={12} /> {photoList.length}
                            </span>
                          )}
                          {list.length === 0 && photoList.length === 0 && (
                            <span className="muted small-text">Sin notas ni fotos</span>
                          )}
                        </div>
                      </div>
                      <Icon name="chevronRight" size={18} className="diary-chevron" />
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {selected && (
        <DayModal date={selected} onClose={() => setSelected(null)} onOpenSettings={onOpenSettings} />
      )}
    </div>
  );
}
