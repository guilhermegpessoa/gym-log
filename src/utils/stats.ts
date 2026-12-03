import type { ActivityLog } from '../types';

/** First day of the week: 0 = Sunday, 1 = Monday. */
export const WEEK_STARTS_ON = 1;

const WEEKDAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

// All dates in the app are plain "YYYY-MM-DD" strings in the user's local
// time. These helpers avoid toISOString(), which shifts days across UTC.

const pad = (n: number) => String(n).padStart(2, '0');

export const toDateString = (d: Date): string =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const parseDateString = (s: string): Date => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export function addDays(dateStr: string, days: number): string {
  const d = parseDateString(dateStr);
  d.setDate(d.getDate() + days);
  return toDateString(d);
}

export function startOfWeek(
  dateStr: string,
  weekStartsOn: number = WEEK_STARTS_ON,
): string {
  const day = parseDateString(dateStr).getDay();
  return addDays(dateStr, -((day - weekStartsOn + 7) % 7));
}

// ─── Period presets ──────────────────────────────────────────

export type PeriodPreset = 'week' | 'month' | '30d' | 'year';

export function presetRange(
  preset: PeriodPreset,
  today: string,
): { start: string; end: string } {
  const [year, month] = today.split('-').map(Number);

  switch (preset) {
    case 'week': {
      const start = startOfWeek(today);
      return { start, end: addDays(start, 6) };
    }
    case 'month':
      return {
        start: `${year}-${pad(month)}-01`,
        end: toDateString(new Date(year, month, 0)), // day 0 = last day of month
      };
    case '30d':
      return { start: addDays(today, -29), end: today };
    case 'year':
      return { start: `${year}-01-01`, end: `${year}-12-31` };
  }
}

/**
 * Keeps a date range valid (start <= end). When the date the user just
 * changed ends up past the other one, the other date follows it, so the
 * range collapses to a single day instead of becoming empty.
 * Empty values (a cleared field) are left alone.
 */
export function adjustRange(
  start: string,
  end: string,
  changed: 'start' | 'end',
): { start: string; end: string } {
  if (!start || !end || start <= end) return { start, end };
  return changed === 'start' ? { start, end: start } : { start: end, end };
}

// ─── Week overview ───────────────────────────────────────────

export interface WeekDay {
  date: string;
  name: string; // "Monday"
  letter: string; // "M"
  count: number; // workouts logged that day
  isToday: boolean;
  isFuture: boolean;
}

export function weekOverview(
  logs: ActivityLog[],
  today: string,
  weekStartsOn: number = WEEK_STARTS_ON,
): { days: WeekDay[]; activeDays: number; workouts: number } {
  const start = startOfWeek(today, weekStartsOn);

  const days: WeekDay[] = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(start, i);
    const name = WEEKDAY_NAMES[parseDateString(date).getDay()];
    return {
      date,
      name,
      letter: name[0],
      count: logs.filter((log) => log.date === date).length,
      isToday: date === today,
      isFuture: date > today,
    };
  });

  return {
    days,
    activeDays: days.filter((d) => d.count > 0).length,
    workouts: days.reduce((sum, d) => sum + d.count, 0),
  };
}

// ─── Period stats ────────────────────────────────────────────

export interface PeriodStats {
  workouts: number;
  activeDays: number;
  /** Sessions per muscle group id, most frequent first. */
  breakdown: { id: string; count: number }[];
  cardio: { sessions: number; totalMinutes: number; totalKm: number };
}

export function computeStats(logs: ActivityLog[]): PeriodStats {
  const counts: Record<string, number> = {};
  let sessions = 0;
  let totalMinutes = 0;
  let totalKm = 0;

  for (const log of logs) {
    for (const id of log.activity_ids) {
      counts[id] = (counts[id] ?? 0) + 1;
    }
    if (log.is_cardio) {
      sessions++;
      if (log.cardio_time) totalMinutes += Number(log.cardio_time);
      if (log.cardio_distance) totalKm += Number(log.cardio_distance);
    }
  }

  return {
    workouts: logs.length,
    activeDays: new Set(logs.map((log) => log.date)).size,
    breakdown: Object.entries(counts)
      .map(([id, count]) => ({ id, count }))
      .sort((a, b) => b.count - a.count || a.id.localeCompare(b.id)),
    cardio: { sessions, totalMinutes, totalKm },
  };
}
