import { describe, expect, it } from 'vitest';
import type { ActivityLog } from '../types';
import {
  addDays,
  adjustRange,
  computeStats,
  presetRange,
  startOfWeek,
  weekOverview,
} from './stats';

const log = (
  date: string,
  activity_ids: string[],
  extra: Partial<ActivityLog> = {},
): ActivityLog => ({
  id: `${date}-${activity_ids.join('')}`,
  date,
  activity_ids,
  is_cardio: false,
  ...extra,
});

describe('date helpers', () => {
  it('adds days across month and year boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('finds the start of the week (Monday by default)', () => {
    // 2026-12-03 is a Thursday
    expect(startOfWeek('2026-12-03')).toBe('2026-11-30');
    expect(startOfWeek('2026-11-30')).toBe('2026-11-30'); // already Monday
    expect(startOfWeek('2026-12-06')).toBe('2026-11-30'); // Sunday belongs to the previous Monday
    expect(startOfWeek('2026-12-03', 0)).toBe('2026-11-29'); // Sunday start
  });
});

describe('presetRange', () => {
  it('returns the week, month, 30 days and year ranges', () => {
    expect(presetRange('week', '2026-12-03')).toEqual({
      start: '2026-11-30',
      end: '2026-12-06',
    });
    expect(presetRange('month', '2026-02-10')).toEqual({
      start: '2026-02-01',
      end: '2026-02-28',
    });
    expect(presetRange('30d', '2026-12-03')).toEqual({
      start: '2026-11-04',
      end: '2026-12-03',
    });
    expect(presetRange('year', '2026-12-03')).toEqual({
      start: '2026-01-01',
      end: '2026-12-31',
    });
  });
});

describe('adjustRange', () => {
  it('leaves a valid range untouched', () => {
    expect(adjustRange('2026-12-01', '2026-12-31', 'start')).toEqual({
      start: '2026-12-01',
      end: '2026-12-31',
    });
    expect(adjustRange('2026-12-05', '2026-12-05', 'end')).toEqual({
      start: '2026-12-05',
      end: '2026-12-05',
    });
  });

  it('moves the end when the start goes past it', () => {
    expect(adjustRange('2026-12-20', '2026-12-10', 'start')).toEqual({
      start: '2026-12-20',
      end: '2026-12-20',
    });
  });

  it('moves the start when the end goes before it', () => {
    expect(adjustRange('2026-12-20', '2026-12-10', 'end')).toEqual({
      start: '2026-12-10',
      end: '2026-12-10',
    });
  });

  it('ignores cleared fields', () => {
    expect(adjustRange('', '2026-12-10', 'start')).toEqual({
      start: '',
      end: '2026-12-10',
    });
    expect(adjustRange('2026-12-20', '', 'end')).toEqual({
      start: '2026-12-20',
      end: '',
    });
  });
});

describe('weekOverview', () => {
  const logs = [
    log('2026-11-30', ['chest']),
    log('2026-12-02', ['back']),
    log('2026-12-02', ['legs']), // two workouts on the same day
    log('2026-11-29', ['abs']), // previous week
  ];

  it('counts active days and workouts for the current week', () => {
    const week = weekOverview(logs, '2026-12-03');
    expect(week.days.map((d) => d.date)[0]).toBe('2026-11-30');
    expect(week.days).toHaveLength(7);
    expect(week.activeDays).toBe(2);
    expect(week.workouts).toBe(3);
  });

  it('flags today and future days', () => {
    const week = weekOverview(logs, '2026-12-03');
    const thursday = week.days[3];
    expect(thursday.isToday).toBe(true);
    expect(thursday.name).toBe('Thursday');
    expect(week.days[4].isFuture).toBe(true);
    expect(week.days[2].isFuture).toBe(false);
  });
});

describe('computeStats', () => {
  const logs = [
    log('2026-12-01', ['chest', 'triceps']),
    log('2026-12-01', ['back'], {
      is_cardio: true,
      cardio_time: 30,
      cardio_distance: 5,
    }),
    log('2026-12-02', ['chest'], { is_cardio: true, cardio_time: 20.5 }),
  ];

  it('counts workouts and distinct active days', () => {
    const stats = computeStats(logs);
    expect(stats.workouts).toBe(3);
    expect(stats.activeDays).toBe(2);
  });

  it('sorts the muscle breakdown by frequency, then id', () => {
    expect(computeStats(logs).breakdown).toEqual([
      { id: 'chest', count: 2 },
      { id: 'back', count: 1 },
      { id: 'triceps', count: 1 },
    ]);
  });

  it('sums cardio sessions, time and distance', () => {
    expect(computeStats(logs).cardio).toEqual({
      sessions: 2,
      totalMinutes: 50.5,
      totalKm: 5,
    });
  });

  it('handles an empty period', () => {
    expect(computeStats([])).toEqual({
      workouts: 0,
      activeDays: 0,
      breakdown: [],
      cardio: { sessions: 0, totalMinutes: 0, totalKm: 0 },
    });
  });
});
