export interface RatingInfo {
  value: number;
  label: string;
  short: string;
  emoji: string;
}

export const RATINGS: RatingInfo[] = [
  { value: 1, label: 'Día muy difícil', short: 'Muy difícil', emoji: '😞' },
  { value: 2, label: 'Día difícil', short: 'Difícil', emoji: '😕' },
  { value: 3, label: 'Día normal', short: 'Normal', emoji: '😐' },
  { value: 4, label: 'Buen día', short: 'Bueno', emoji: '🙂' },
  { value: 5, label: 'Gran día', short: 'Genial', emoji: '😄' },
];

export function ratingInfo(value: number | null | undefined): RatingInfo | null {
  if (!value) return null;
  return RATINGS.find((r) => r.value === value) ?? null;
}

export function ratingClass(value: number | null | undefined): string {
  return value && value >= 1 && value <= 5 ? `rating-${Math.round(value)}` : 'rating-none';
}

export function averageLabel(avg: number | null): string {
  if (avg == null || Number.isNaN(avg)) return '—';
  return avg.toFixed(1);
}
