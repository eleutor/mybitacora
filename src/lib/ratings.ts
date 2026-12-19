import { getLanguage, translate, type TranslationKey } from './i18n';

export interface RatingInfo {
  value: number;
  label: string;
  short: string;
  emoji: string;
}

const RATING_DEFS: {
  value: number;
  labelKey: TranslationKey;
  shortKey: TranslationKey;
  emoji: string;
}[] = [
  { value: 1, labelKey: 'rating.1.label', shortKey: 'rating.1.short', emoji: '😞' },
  { value: 2, labelKey: 'rating.2.label', shortKey: 'rating.2.short', emoji: '😕' },
  { value: 3, labelKey: 'rating.3.label', shortKey: 'rating.3.short', emoji: '😐' },
  { value: 4, labelKey: 'rating.4.label', shortKey: 'rating.4.short', emoji: '🙂' },
  { value: 5, labelKey: 'rating.5.label', shortKey: 'rating.5.short', emoji: '😄' },
];

export function getRatings(): RatingInfo[] {
  const lang = getLanguage();
  return RATING_DEFS.map((r) => ({
    value: r.value,
    label: translate(lang, r.labelKey),
    short: translate(lang, r.shortKey),
    emoji: r.emoji,
  }));
}

export function ratingInfo(value: number | null | undefined): RatingInfo | null {
  if (!value) return null;
  return getRatings().find((r) => r.value === value) ?? null;
}

export function ratingClass(value: number | null | undefined): string {
  return value && value >= 1 && value <= 5 ? `rating-${Math.round(value)}` : 'rating-none';
}

export function averageLabel(avg: number | null): string {
  if (avg == null || Number.isNaN(avg)) return '—';
  return avg.toFixed(1);
}
