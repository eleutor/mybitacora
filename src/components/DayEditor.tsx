import { useState } from 'react';
import { useJournal } from '../context/JournalContext';
import { useDraftField } from '../hooks/useDraftField';
import { addDays, formatLongDate, todayKey } from '../lib/dates';
import { isDayEmpty } from '../lib/journal';
import { ratingInfo } from '../lib/ratings';
import { Composer } from './Composer';
import { EntryCard } from './EntryCard';
import { GoodThingCard } from './GoodThingCard';
import { Icon } from './Icons';
import { PhotosCard } from './PhotosCard';
import { RatingPicker } from './RatingPicker';

interface DayEditorProps {
  date: string;
  onOpenSettings?: () => void;
  onDeleted?: () => void;
}

export function DayEditor({ date, onOpenSettings, onDeleted }: DayEditorProps) {
  const {
    days,
    entriesByDate,
    photosByDate,
    updateDay,
    updateEntryText,
    removeEntry,
    removeDay,
  } = useJournal();
  const day = days[date];
  const entries = entriesByDate[date] ?? [];
  const photos = photosByDate[date] ?? [];

  const summaryField = useDraftField(day?.summary ?? '', (value) =>
    updateDay(date, { summary: value }),
  );
  const goodField = useDraftField(day?.goodThing ?? '', (value) =>
    updateDay(date, { goodThing: value }),
  );

  const [confirmDeleteDay, setConfirmDeleteDay] = useState(false);
  const [deletingDay, setDeletingDay] = useState(false);

  const today = todayKey();
  const eyebrow = date === today ? 'Hoy' : date === addDays(today, -1) ? 'Ayer' : 'Diario';
  const info = ratingInfo(day?.rating ?? null);
  const audioCount = entries.filter((e) => e.type === 'audio').length;
  const noteCount = entries.length - audioCount;
  const hasContent = !isDayEmpty(day, entries, photos.length);

  const deleteWholeDay = async () => {
    if (deletingDay) return;
    setDeletingDay(true);
    try {
      await removeDay(date);
      summaryField.setValue('');
      goodField.setValue('');
      setConfirmDeleteDay(false);
      onDeleted?.();
    } finally {
      setDeletingDay(false);
    }
  };

  return (
    <div className="day-editor">
      <header className="day-head">
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h2 className="day-title">{formatLongDate(date)}</h2>
        </div>
        {(entries.length > 0 || photos.length > 0) && (
          <div className="day-counts" aria-label="Resumen de recuerdos del día">
            {noteCount > 0 && (
              <span className="pill">
                <Icon name="pencil" size={13} /> {noteCount}
              </span>
            )}
            {audioCount > 0 && (
              <span className="pill">
                <Icon name="mic" size={13} /> {audioCount}
              </span>
            )}
            {photos.length > 0 && (
              <span className="pill">
                <Icon name="image" size={13} /> {photos.length}
              </span>
            )}
          </div>
        )}
      </header>

      <section className="card day-rating-card">
        <div className="section-head">
          <h3>¿Qué tal ha ido el día?</h3>
          {info && (
            <span className={`rating-current rating-${info.value}`}>
              {info.emoji} {info.label}
            </span>
          )}
        </div>
        <RatingPicker value={day?.rating ?? null} onChange={(v) => void updateDay(date, { rating: v })} />
        <label className="field-label" htmlFor={`summary-${date}`}>
          Resumen del día <span className="muted">(opcional, para reconocerlo en el calendario)</span>
        </label>
        <input
          id={`summary-${date}`}
          className="input"
          type="text"
          maxLength={140}
          value={summaryField.value}
          placeholder="En una frase: ¿cómo recordarías este día?"
          onChange={(e) => summaryField.setValue(e.target.value)}
          onBlur={summaryField.flush}
          onKeyDown={(e) => {
            if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
          }}
        />
      </section>

      <section className="day-thoughts" aria-label="Tus pensamientos de hoy">
        <div className="section-head">
          <div>
            <h3>Cuéntalo a tu manera</h3>
            <p className="hint">Escribe o graba lo que quieras soltar. Es solo tuyo.</p>
          </div>
        </div>
        <Composer date={date} onOpenSettings={onOpenSettings} />
        {entries.length > 0 && (
          <>
            <div className="section-head entries-head">
              <h3>Lo que has guardado</h3>
              <span className="muted small-text">
                {entries.length === 1 ? '1 entrada' : `${entries.length} entradas`}
              </span>
            </div>
            <div className="entry-list">
              {entries.map((entry) => (
                <EntryCard
                  key={entry.id}
                  entry={entry}
                  onSaveText={updateEntryText}
                  onDelete={removeEntry}
                />
              ))}
            </div>
          </>
        )}
      </section>

      <GoodThingCard
        date={date}
        value={goodField.value}
        onChange={goodField.setValue}
        onFlush={goodField.flush}
      />

      <PhotosCard date={date} />

      {hasContent && (
        <div className="day-footer">
          {confirmDeleteDay ? (
            <div className="confirm-bar standalone">
              <span>
                ¿Borrar todo lo de este día? Se eliminarán la valoración, las notas, los audios y las
                fotos.
              </span>
              <div className="confirm-actions">
                <button
                  type="button"
                  className="btn ghost small"
                  onClick={() => setConfirmDeleteDay(false)}
                  disabled={deletingDay}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  className="btn danger small"
                  onClick={() => void deleteWholeDay()}
                  disabled={deletingDay}
                >
                  <Icon name="trash" size={14} />
                  {deletingDay ? 'Borrando…' : 'Borrar día'}
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              className="link-btn danger"
              onClick={() => setConfirmDeleteDay(true)}
            >
              <Icon name="trash" size={14} />
              Borrar este día
            </button>
          )}
        </div>
      )}
    </div>
  );
}
