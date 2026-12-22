import { useState } from 'react';
import { useJournal } from '../context/JournalContext';
import { useDraftField } from '../hooks/useDraftField';
import { addDays, formatLongDate, todayKey } from '../lib/dates';
import { useI18n } from '../lib/i18n';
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
  /** On Hoy the quick capture already provides the composer above the day ritual. */
  hideComposer?: boolean;
}

export function DayEditor({ date, onOpenSettings, onDeleted, hideComposer = false }: DayEditorProps) {
  const { t } = useI18n();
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
  const eyebrow =
    date === today
      ? t('day.today')
      : date === addDays(today, -1)
        ? t('day.yesterday')
        : t('day.diary');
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
          <div className="day-counts" aria-label={t('day.countsAria')}>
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
          <h3>{t('day.rating.title')}</h3>
          {info && (
            <span className={`rating-current rating-${info.value}`}>
              {info.emoji} {info.label}
            </span>
          )}
        </div>
        <RatingPicker value={day?.rating ?? null} onChange={(v) => void updateDay(date, { rating: v })} />
        <label className="field-label" htmlFor={`summary-${date}`}>
          {t('day.rating.summaryLabel')}{' '}
          <span className="muted">{t('day.rating.summaryOptional')}</span>
        </label>
        <input
          id={`summary-${date}`}
          className="input"
          type="text"
          maxLength={140}
          value={summaryField.value}
          placeholder={t('day.rating.summaryPlaceholder')}
          onChange={(e) => summaryField.setValue(e.target.value)}
          onBlur={summaryField.flush}
          onKeyDown={(e) => {
            if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
          }}
        />
      </section>

      {(!hideComposer || entries.length > 0) && (
        <section className="day-thoughts" aria-label={t('day.thoughtsAria')}>
          {!hideComposer && (
            <>
              <div className="section-head">
                <div>
                  <h3>{t('day.thoughts.title')}</h3>
                  <p className="hint">{t('day.thoughts.hint')}</p>
                </div>
              </div>
              <Composer date={date} onOpenSettings={onOpenSettings} />
            </>
          )}
          {entries.length > 0 && (
            <>
              <div className={`section-head${hideComposer ? '' : ' entries-head'}`}>
                <h3>{t('day.saved.title')}</h3>
                <span className="muted small-text">
                  {entries.length === 1
                    ? t('day.entries.one')
                    : t('day.entries.other', { count: entries.length })}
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
      )}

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
              <span>{t('day.delete.confirm')}</span>
              <div className="confirm-actions">
                <button
                  type="button"
                  className="btn ghost small"
                  onClick={() => setConfirmDeleteDay(false)}
                  disabled={deletingDay}
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="button"
                  className="btn danger small"
                  onClick={() => void deleteWholeDay()}
                  disabled={deletingDay}
                >
                  <Icon name="trash" size={14} />
                  {deletingDay ? t('day.delete.deleting') : t('day.delete.button')}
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
              {t('day.delete.button')}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
