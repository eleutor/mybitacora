import type { DayRecord, EntryRecord, PhotoRecord } from '../types';
import { addDays, daysBetween, fromDateKey, mondayIndex, todayKey } from './dates';
import { countRecordedDays } from './journal';

export interface OverallStats {
  totalRated: number;
  average: number | null;
  distribution: Record<number, number>;
  recordedDays: number;
  totalEntries: number;
  textEntries: number;
  audioEntries: number;
  totalAudioSeconds: number;
  photosCount: number;
  goodThingsCount: number;
  weekdayAverages: (number | null)[];
  weekdayCounts: number[];
  hasAnyData: boolean;
}

export function isActiveDay(
  day: DayRecord | undefined,
  entries: EntryRecord[] | undefined,
  photoCount = 0,
): boolean {
  return (
    day?.rating != null ||
    !!day?.summary?.trim() ||
    !!day?.goodThing?.trim() ||
    (entries?.length ?? 0) > 0 ||
    photoCount > 0
  );
}

export function computeOverallStats(
  days: Record<string, DayRecord>,
  entriesByDate: Record<string, EntryRecord[]>,
  entries: EntryRecord[],
  photos: PhotoRecord[] = [],
  photosByDate: Record<string, PhotoRecord[]> = {},
): OverallStats {
  const distribution: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let sum = 0;
  let totalRated = 0;
  let goodThingsCount = 0;
  const weekdaySums = [0, 0, 0, 0, 0, 0, 0];
  const weekdayCounts = [0, 0, 0, 0, 0, 0, 0];
  const activeKeys = new Set<string>();

  for (const [date, day] of Object.entries(days)) {
    if (day.goodThing?.trim()) goodThingsCount++;
    if (isActiveDay(day, entriesByDate[date], photosByDate[date]?.length ?? 0)) {
      activeKeys.add(date);
    }
    if (day.rating != null && day.rating >= 1 && day.rating <= 5) {
      totalRated++;
      sum += day.rating;
      distribution[day.rating] = (distribution[day.rating] ?? 0) + 1;
      const wd = mondayIndex(fromDateKey(date));
      weekdaySums[wd] += day.rating;
      weekdayCounts[wd]++;
    }
  }
  for (const [date, list] of Object.entries(entriesByDate)) {
    if (list.length > 0) activeKeys.add(date);
  }
  for (const [date, list] of Object.entries(photosByDate)) {
    if (list.length > 0) activeKeys.add(date);
  }

  const weekdayAverages = weekdaySums.map((s, i) =>
    weekdayCounts[i] > 0 ? s / weekdayCounts[i] : null,
  );

  const audioEntries = entries.filter((e) => e.type === 'audio');
  const totalAudioSeconds = audioEntries.reduce((acc, e) => acc + (e.duration ?? 0), 0);

  return {
    totalRated,
    average: totalRated > 0 ? sum / totalRated : null,
    distribution,
    recordedDays: countRecordedDays(days, entriesByDate, photosByDate),
    totalEntries: entries.length,
    textEntries: entries.length - audioEntries.length,
    audioEntries: audioEntries.length,
    totalAudioSeconds,
    photosCount: photos.length,
    goodThingsCount,
    weekdayAverages,
    weekdayCounts,
    hasAnyData: activeKeys.size > 0,
  };
}

export interface MonthStats {
  rated: number;
  average: number | null;
  entries: number;
  audios: number;
}

export function computeMonthStats(
  days: Record<string, DayRecord>,
  entriesByDate: Record<string, EntryRecord[]>,
  year: number,
  month: number,
): MonthStats {
  const prefix = `${year}-${String(month + 1).padStart(2, '0')}`;
  let rated = 0;
  let sum = 0;
  let entries = 0;
  let audios = 0;
  for (const [date, day] of Object.entries(days)) {
    if (!date.startsWith(prefix)) continue;
    if (day.rating != null) {
      rated++;
      sum += day.rating;
    }
  }
  for (const [date, list] of Object.entries(entriesByDate)) {
    if (!date.startsWith(prefix)) continue;
    entries += list.length;
    audios += list.filter((e) => e.type === 'audio').length;
  }
  return { rated, average: rated > 0 ? sum / rated : null, entries, audios };
}

export interface TrendPoint {
  key: string;
  rating: number;
  /** 0..1 position within the range */
  x: number;
}

export function getTrendPoints(
  days: Record<string, DayRecord>,
  rangeDays: number,
  endKey: string = todayKey(),
): TrendPoint[] {
  const startKey = addDays(endKey, -(rangeDays - 1));
  const points: TrendPoint[] = [];
  for (const [date, day] of Object.entries(days)) {
    if (day.rating == null || day.rating < 1 || day.rating > 5) continue;
    if (date < startKey || date > endKey) continue;
    const diff = daysBetween(startKey, date);
    points.push({ key: date, rating: day.rating, x: rangeDays <= 1 ? 0.5 : diff / (rangeDays - 1) });
  }
  return points.sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
}
