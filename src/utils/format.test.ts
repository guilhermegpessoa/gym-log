import { describe, expect, it } from 'vitest';
import {
  formatDuration,
  formatPace,
  splitDuration,
  toDecimalMinutes,
} from './format';

describe('formatPace', () => {
  it('formats a whole-minute pace', () => {
    expect(formatPace(30, 5)).toBe('6:00');
  });

  it('formats a pace with seconds', () => {
    expect(formatPace(33, 6)).toBe('5:30');
  });

  it('never outputs 60 seconds', () => {
    expect(formatPace(29.999, 5)).toBe('6:00');
  });

  it('returns a placeholder for missing or invalid input', () => {
    expect(formatPace(0, 5)).toBe('--:--');
    expect(formatPace(30, 0)).toBe('--:--');
    expect(formatPace(NaN, 5)).toBe('--:--');
  });
});

describe('toDecimalMinutes / splitDuration', () => {
  it('converts 40:34 to decimal minutes and back', () => {
    const decimal = toDecimalMinutes(0, 40, 34);
    expect(decimal).toBeCloseTo(40.5667, 4);
    expect(splitDuration(decimal)).toEqual({ hours: 0, min: 40, sec: 34 });
  });

  it('handles hours: 1:05:00 is 65 minutes', () => {
    expect(toDecimalMinutes(1, 5, 0)).toBe(65);
    expect(splitDuration(65)).toEqual({ hours: 1, min: 5, sec: 0 });
  });

  it('round-trips every second of three hours', () => {
    for (let total = 0; total < 3 * 3600; total++) {
      const hours = Math.floor(total / 3600);
      const min = Math.floor((total % 3600) / 60);
      const sec = total % 60;
      expect(splitDuration(toDecimalMinutes(hours, min, sec))).toEqual({
        hours,
        min,
        sec,
      });
    }
  });

  it('keeps whole minutes (existing data) as :00', () => {
    expect(splitDuration(30)).toEqual({ hours: 0, min: 30, sec: 0 });
    expect(splitDuration(150)).toEqual({ hours: 2, min: 30, sec: 0 });
  });
});

describe('formatDuration', () => {
  it('formats m:ss', () => {
    expect(formatDuration(40.5667)).toBe('40:34');
    expect(formatDuration(30)).toBe('30:00');
    expect(formatDuration(0.5)).toBe('0:30');
  });

  it('switches to h:mm:ss from one hour', () => {
    expect(formatDuration(65.5)).toBe('1:05:30');
    expect(formatDuration(120)).toBe('2:00:00');
  });

  it('handles invalid input gracefully', () => {
    expect(formatDuration(-5)).toBe('0:00');
  });
});
