import { useMemo, useState } from 'react';
import { useJournal } from '../context/JournalContext';
import { addDays, formatLongDate, todayKey } from '../lib/dates';
import { useI18n } from '../lib/i18n';
import type { EntryRecord } from '../types';
import { EntryCard } from '../components/EntryCard';
import { Icon } from '../components/Icons';
import { ThoughtCapture } from '../components/ThoughtCapture';

interface ThoughtsViewProps {
  onOpenSettings?: () => void;
}

type Filter = 'all' | 'text' | 'audio';

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function ThoughtsView({ onOpenSettings }: ThoughtsViewProps) {
  const { t } = useI18n();
  const { entries, updateEntryText, removeEntry } = useJournal();
  const today = todayKey();
  const yesterday = addDays(today, -1);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');

  const filtered = useMemo(() => {
    const q = normalize(query.trim());
    return [...entries]
      .filter((entry) => {
        if (filter === 'text' && entry.type !== 'text') return false;
        if (filter === 'audio' && entry.type !== 'audio') return false;
        if (!q) return true;
        const haystack = normalize(
          `${entry.text} ${entry.date} ${formatLongDate(entry.date)}`,
        );
        return haystack.includes(q);
      })
      .sort((a, b) => b.createdAt - a.createdAt);
  }, [entries, filter, query]);

  const groups = useMemo(() => {
    const map = new Map<string, EntryRecord[]>();
    for (const entry of filtered) {
      const list = map.get(entry.date);
      if (list) list.push(entry);
      else map.set(entry.date, [entry]);
    }
    return [...map.entries()]
      .sort(([a], [b]) => (a < b ? 1 : -1))
      .map(([date, list]) => ({
        date,
        label:
          date === today
            ? t('day.today')
            : date === yesterday
              ? t('day.yesterday')
              : formatLongDate(date),
        entries: [...list].sort((a, b) => b.createdAt - a.createdAt),
      }));
  }, [filtered, today, yesterday, t]);

  const total = entries.length;
  const filters: { value: Filter; label: string }[] = [
    { value: 'all', label: t('thoughts.filterAll') },
    { value: 'text', label: t('thoughts.filterText') },
    { value: 'audio', label: t('thoughts.filterAudio') },
  ];

  return (
    <div className="view">
      <header className="view-head">
        <div>
          <p className="eyebrow">{t('thoughts.eyebrow')}</p>
          <h1>{t('thoughts.title')}</h1>
        </div>
        <span className="muted small-text">
          {total === 1 ? t('thoughts.countOne') : t('thoughts.countOther', { count: total })}
        </span>
      </header>

      <ThoughtCapture onOpenSettings={onOpenSettings} />

      {total > 0 && (
        <div className="diary-toolbar">
          <div className="search-box">
            <Icon name="search" size={17} />
            <input
              type="search"
              className="search-input"
              placeholder={t('thoughts.searchPlaceholder')}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label={t('thoughts.searchAria')}
            />
          </div>
          <div className="chips" role="group" aria-label={t('thoughts.filterAria')}>
            {filters.map((item) => (
              <button
                key={item.value}
                type="button"
                className={`chip${filter === item.value ? ' active' : ''}`}
                aria-pressed={filter === item.value}
                onClick={() => setFilter(item.value)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {total === 0 ? (
        <div className="empty-state card">
          <div className="empty-icon" aria-hidden="true">
            <Icon name="feather" size={30} />
          </div>
          <h2>{t('thoughts.emptyTitle')}</h2>
          <p className="muted">{t('thoughts.emptyText')}</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-card">
          <Icon name="search" size={24} />
          <p>{t('thoughts.noResults')}</p>
          <button
            type="button"
            className="link-btn"
            onClick={() => {
              setQuery('');
              setFilter('all');
            }}
          >
            {t('thoughts.clearFilters')}
          </button>
        </div>
      ) : (
        <div className="thought-stream">
          {groups.map((group) => (
            <section key={group.date} className="thought-group">
              <div className="thought-group-head">
                <h2 className="group-title">{group.label}</h2>
                <span className="muted small-text">
                  {group.entries.length === 1
                    ? t('thoughts.groupCountOne')
                    : t('thoughts.groupCountOther', { count: group.entries.length })}
                </span>
              </div>
              <div className="entry-list">
                {group.entries.map((entry) => (
                  <EntryCard
                    key={entry.id}
                    entry={entry}
                    onSaveText={updateEntryText}
                    onDelete={removeEntry}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
