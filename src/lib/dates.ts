const pad = (n: number) => String(n).padStart(2, '0');

export function toDateKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function fromDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

export function todayKey(): string {
  return toDateKey(new Date());
}

export function addDays(key: string, delta: number): string {
  const d = fromDateKey(key);
  d.setDate(d.getDate() + delta);
  return toDateKey(d);
}

export function daysBetween(a: string, b: string): number {
  const ms = fromDateKey(b).getTime() - fromDateKey(a).getTime();
  return Math.round(ms / 86400000);
}

const LONG_FMT = new Intl.DateTimeFormat('es-ES', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

const SHORT_FMT = new Intl.DateTimeFormat('es-ES', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

const MONTH_FMT = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' });

const WEEKDAY_SHORT = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const WEEKDAY_LONG = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];

export function formatLongDate(key: string): string {
  const s = LONG_FMT.format(fromDateKey(key));
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function formatShortDate(key: string): string {
  return SHORT_FMT.format(fromDateKey(key)).replace('.', '');
}

export function formatMonthYear(year: number, month: number): string {
  const s = MONTH_FMT.format(new Date(year, month, 1));
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function monthKey(year: number, month: number): string {
  return `${year}-${pad(month + 1)}`;
}

/** Monday-based weekday index: 0 = lunes ... 6 = domingo */
export function mondayIndex(d: Date): number {
  return (d.getDay() + 6) % 7;
}

export function weekdayShort(mondayIdx: number): string {
  return WEEKDAY_SHORT[mondayIdx];
}

export function weekdayLong(mondayIdx: number): string {
  return WEEKDAY_LONG[mondayIdx];
}

export interface CalendarCell {
  key: string;
  day: number;
  inMonth: boolean;
}

/** Returns weeks (each 7 cells, Monday first) covering the given month. */
export function getMonthGrid(year: number, month: number): CalendarCell[][] {
  const first = new Date(year, month, 1);
  const offset = mondayIndex(first);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const totalCells = Math.ceil((offset + daysInMonth) / 7) * 7;
  const start = new Date(year, month, 1 - offset);
  const cells: CalendarCell[] = [];
  for (let i = 0; i < totalCells; i++) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    cells.push({ key: toDateKey(d), day: d.getDate(), inMonth: d.getMonth() === month });
  }
  const weeks: CalendarCell[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds));
  const m = Math.floor(s / 60);
  const sec = s % 60;
  if (m >= 60) {
    const h = Math.floor(m / 60);
    return `${h}:${pad(m % 60)}:${pad(sec)}`;
  }
  return `${m}:${pad(sec)}`;
}

export function formatRelativeTime(ts: number): string {
  const d = new Date(ts);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
