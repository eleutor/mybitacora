import { useMemo, useState } from 'react';
import { useJournal } from '../context/JournalContext';
import { formatDuration, todayKey, weekdayLong, weekdayShort } from '../lib/dates';
import { useI18n, type TranslationKey } from '../lib/i18n';
import { getRatings, ratingClass, ratingInfo } from '../lib/ratings';
import { computeOverallStats, getTrendPoints } from '../lib/stats';
import { Icon } from '../components/Icons';
import { TrendChart } from '../components/TrendChart';

interface StatsViewProps {
  onGoToday: () => void;
}

const RANGES: { value: number; labelKey: TranslationKey }[] = [
  { value: 30, labelKey: 'stats.range.30' },
  { value: 90, labelKey: 'stats.range.90' },
  { value: 365, labelKey: 'stats.range.year' },
];

export function StatsView({ onGoToday }: StatsViewProps) {
  const { t } = useI18n();
  const { days, entries, entriesByDate, photos, photosByDate } = useJournal();
  const [range, setRange] = useState(30);
  const today = todayKey();
  const ratings = getRatings();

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
            <p className="eyebrow">{t('stats.eyebrow')}</p>
            <h1>{t('stats.title')}</h1>
          </div>
        </header>
        <div className="empty-state card">
          <div className="empty-icon" aria-hidden="true">
            <Icon name="chart" size={32} />
          </div>
          <h2>{t('stats.emptyTitle')}</h2>
          <p className="muted">{t('stats.emptyText')}</p>
          <button type="button" className="btn primary" onClick={onGoToday}>
            <Icon name="pencil" size={17} />
            {t('stats.emptyCta')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="view">
      <header className="view-head">
        <div>
          <p className="eyebrow">{t('stats.eyebrow')}</p>
          <h1>{t('stats.title')}</h1>
        </div>
        <span className="muted small-text">{t('stats.subtitle')}</span>
      </header>

      <section className={`card stats-hero ${avgClass}`}>
        <div className="stats-hero-text">
          <p className="eyebrow">{t('stats.avg.eyebrow')}</p>
          <div className="avg-big">
            {avg != null ? avg.toFixed(1) : '—'}
            <span>/ 5</span>
          </div>
          <p className="avg-caption">
            {avgInfo
              ? t('stats.avg.captionWith', {
                  emoji: avgInfo.emoji,
                  label: avgInfo.label.toLowerCase(),
                })
              : t('stats.avg.captionNone')}
          </p>
          <p className="hint">
            {stats.totalRated === 0
              ? t('stats.avg.hintNone')
              : stats.totalRated === 1
                ? t('stats.avg.hintOne')
                : t('stats.avg.hintOther', { count: stats.totalRated })}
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
          <span className="stat-label">{t('stats.tile.days')}</span>
        </div>
        <div className="card stat-tile">
          <span className="stat-icon good">
            <Icon name="sparkles" size={18} />
          </span>
          <span className="stat-value">{stats.goodThingsCount}</span>
          <span className="stat-label">{t('stats.tile.good')}</span>
        </div>
        <div className="card stat-tile">
          <span className="stat-icon">
            <Icon name="pencil" size={18} />
          </span>
          <span className="stat-value">{stats.totalEntries}</span>
          <span className="stat-label">
            {t('stats.tile.entries', { notes: stats.textEntries, audios: stats.audioEntries })}
          </span>
        </div>
        <div className="card stat-tile">
          <span className="stat-icon photo">
            <Icon name="image" size={18} />
          </span>
          <span className="stat-value">{stats.photosCount}</span>
          <span className="stat-label">{t('stats.tile.photos')}</span>
        </div>
        <div className="card stat-tile">
          <span className="stat-icon">
            <Icon name="clock" size={18} />
          </span>
          <span className="stat-value">{formatDuration(stats.totalAudioSeconds)}</span>
          <span className="stat-label">{t('stats.tile.audioTime')}</span>
        </div>
      </div>

      <section className="card stats-card">
        <div className="section-head">
          <h3>{t('stats.trend.title')}</h3>
          <div className="segmented small" role="group" aria-label={t('stats.trend.periodAria')}>
            {RANGES.map((r) => (
              <button
                key={r.value}
                type="button"
                className={`segmented-btn${range === r.value ? ' active' : ''}`}
                aria-pressed={range === r.value}
                onClick={() => setRange(r.value)}
              >
                {t(r.labelKey)}
              </button>
            ))}
          </div>
        </div>
        <TrendChart points={points} rangeDays={range} endKey={today} />
      </section>

      <div className="stats-two-col">
        <section className="card stats-card">
          <div className="section-head">
            <h3>{t('stats.dist.title')}</h3>
            <span className="muted small-text">
              {stats.totalRated === 1
                ? t('stats.dist.ratedOne')
                : t('stats.dist.rated', { count: stats.totalRated })}
            </span>
          </div>
          {stats.totalRated === 0 ? (
            <p className="muted small-text">{t('stats.dist.none')}</p>
          ) : (
            <div className="dist-list">
              {[...ratings].reverse().map((r) => {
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
            <h3>{t('stats.weekday.title')}</h3>
            {bestWeekday && (
              <span className="badge accent">
                {t('stats.weekday.best', {
                  day: weekdayLong(bestWeekday.idx),
                  avg: bestWeekday.avg.toFixed(1),
                })}
              </span>
            )}
          </div>
          {stats.totalRated === 0 ? (
            <p className="muted small-text">{t('stats.weekday.none')}</p>
          ) : (
            <div className="weekday-chart" role="img" aria-label={t('stats.weekday.aria')}>
              {stats.weekdayAverages.map((value, i) => {
                const pct = value != null ? Math.max(6, (value / 5) * 100) : 0;
                return (
                  <div
                    key={i}
                    className={`weekday-col${bestWeekday?.idx === i ? ' best' : ''}`}
                    title={
                      value != null
                        ? t('stats.weekday.tooltipValue', {
                            day: weekdayLong(i),
                            avg: value.toFixed(1),
                            count: stats.weekdayCounts[i],
                          })
                        : t('stats.weekday.tooltipNone', { day: weekdayLong(i) })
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
