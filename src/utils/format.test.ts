import { describe, expect, it } from 'vitest';
import { formatPace } from './format';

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
