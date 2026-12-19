import type { DayRecord, EntryRecord, PhotoRecord } from '../types';

export function collapseWhitespace(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

export function truncate(text: string, max: number): string {
  const clean = collapseWhitespace(text);
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).trimEnd()}…`;
}

/**
 * Brief description of a day for the calendar and diary:
 * explicit summary → something good about the day → first note/transcript.
 */
export function getDaySummary(
  day: DayRecord | undefined,
  entries: EntryRecord[] | undefined,
  max = 110,
): string {
  const own = day?.summary?.trim();
  if (own) return truncate(own, max);
  if (!entries?.length) {
    const good = day?.goodThing?.trim();
    if (good) return truncate(good, max);
    return '';
  }
  const source =
    entries.find((e) => e.type === 'text' && e.text.trim())?.text ??
    entries.find((e) => e.text.trim())?.text ??
    '';
  if (source) return truncate(source, max);
  const good = day?.goodThing?.trim();
  return good ? truncate(good, max) : '';
}

export function isDayEmpty(
  day: DayRecord | undefined,
  entries: EntryRecord[] | undefined,
  photoCount = 0,
): boolean {
  const hasEntries = !!entries && entries.length > 0;
  const hasRating = day?.rating != null;
  const hasSummary = !!day?.summary?.trim();
  const hasGoodThing = !!day?.goodThing?.trim();
  return !hasEntries && !hasRating && !hasSummary && !hasGoodThing && photoCount === 0;
}

export function countRecordedDays(
  days: Record<string, DayRecord>,
  entriesByDate: Record<string, EntryRecord[]>,
  photosByDate: Record<string, PhotoRecord[]> = {},
): number {
  const keys = new Set<string>();
  for (const [date, d] of Object.entries(days)) {
    if (
      d.rating != null ||
      d.summary?.trim() ||
      d.goodThing?.trim() ||
      (entriesByDate[date]?.length ?? 0) > 0 ||
      (photosByDate[date]?.length ?? 0) > 0
    ) {
      keys.add(date);
    }
  }
  for (const [date, list] of Object.entries(entriesByDate)) {
    if (list.length > 0) keys.add(date);
  }
  for (const [date, list] of Object.entries(photosByDate)) {
    if (list.length > 0) keys.add(date);
  }
  return keys.size;
}
