import { RATINGS, ratingClass } from '../lib/ratings';

interface RatingPickerProps {
  value: number | null;
  onChange: (value: number | null) => void;
  compact?: boolean;
}

export function RatingPicker({ value, onChange, compact = false }: RatingPickerProps) {
  return (
    <div className={`rating-picker${compact ? ' compact' : ''}`} role="group" aria-label="Valoración del día">
      {RATINGS.map((r) => {
        const active = value === r.value;
        return (
          <button
            key={r.value}
            type="button"
            className={`rating-btn ${ratingClass(r.value)}${active ? ' active' : ''}`}
            aria-pressed={active}
            title={active ? 'Pulsa de nuevo para quitar la valoración' : r.label}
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
