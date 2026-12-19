import { useI18n } from '../lib/i18n';
import { getRatings, ratingClass } from '../lib/ratings';

interface RatingPickerProps {
  value: number | null;
  onChange: (value: number | null) => void;
  compact?: boolean;
}

export function RatingPicker({ value, onChange, compact = false }: RatingPickerProps) {
  const { t } = useI18n();
  const ratings = getRatings();

  return (
    <div
      className={`rating-picker${compact ? ' compact' : ''}`}
      role="group"
      aria-label={t('rating.picker.aria')}
    >
      {ratings.map((r) => {
        const active = value === r.value;
        return (
          <button
            key={r.value}
            type="button"
            className={`rating-btn ${ratingClass(r.value)}${active ? ' active' : ''}`}
            aria-pressed={active}
            title={active ? t('rating.picker.removeTitle') : r.label}
            onClick={() => onChange(active ? null : r.value)}
          >
            <span className="rating-emoji" aria-hidden="true">
              {r.emoji}
            </span>
            <span className="rating-label">{r.short}</span>
          </button>
        );
      })}
    </div>
  );
}
