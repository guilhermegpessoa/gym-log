import { describe, expect, it } from 'vitest';
import {
  formatWeights,
  getWeights,
  hasVaryingWeights,
  parseLegacyWeight,
  parseWeight,
  resizeWeights,
} from './weights';

describe('parseWeight', () => {
  it('parses numbers, decimal commas and empty values', () => {
    expect(parseWeight('40')).toBe(40);
    expect(parseWeight('6,25')).toBe(6.25);
    expect(parseWeight(' 12.5 ')).toBe(12.5);
    expect(parseWeight('')).toBeNull();
    expect(parseWeight('abc')).toBeNull();
    expect(parseWeight('-5')).toBeNull();
  });
});

describe('resizeWeights', () => {
  it('truncates when there are fewer sets', () => {
    expect(resizeWeights([20, 25, 30], 2, null)).toEqual([20, 25]);
  });

  it('repeats the last value when there are more sets', () => {
    expect(resizeWeights([20, 25], 4, null)).toEqual([20, 25, 25, 25]);
  });

  it('fills an empty list and always keeps at least one set', () => {
    expect(resizeWeights<number | null>([], 3, null)).toEqual([null, null, null]);
    expect(resizeWeights([10], 0, null)).toEqual([10]);
  });
});

describe('parseLegacyWeight', () => {
  it('applies a single value to every set', () => {
    expect(parseLegacyWeight('40', 3)).toEqual([40, 40, 40]);
  });

  it('reads one weight per set from "a-b-c"', () => {
    expect(parseLegacyWeight('23-27-32', 3)).toEqual([23, 27, 32]);
    expect(parseLegacyWeight('15-20-20', 3)).toEqual([15, 20, 20]);
  });

  it('handles decimal commas and empty text', () => {
    expect(parseLegacyWeight('6,25', 3)).toEqual([6.25, 6.25, 6.25]);
    expect(parseLegacyWeight('', 3)).toEqual([null, null, null]);
    expect(parseLegacyWeight(undefined, 2)).toEqual([null, null]);
  });

  it('adjusts when the number of values differs from the sets', () => {
    expect(parseLegacyWeight('20-30', 3)).toEqual([20, 30, 30]);
    expect(parseLegacyWeight('20-30-40', 2)).toEqual([20, 30]);
  });
});

describe('getWeights', () => {
  it('prefers the new weights list', () => {
    expect(getWeights({ sets: 3, weights: [10, 12, 14], weight: '99' })).toEqual([
      10, 12, 14,
    ]);
  });

  it('falls back to the legacy text', () => {
    expect(getWeights({ sets: 3, weight: '23-27-32' })).toEqual([23, 27, 32]);
  });

  it('follows a changed number of sets', () => {
    expect(getWeights({ sets: 4, weights: [10, 12] })).toEqual([10, 12, 12, 12]);
  });
});

describe('formatWeights', () => {
  it('formats the three cases', () => {
    expect(formatWeights([null, null, null])).toBe('—');
    expect(formatWeights([40, 40, 40])).toBe('40kg');
    expect(formatWeights([23, 27, 32])).toBe('23-27-32kg');
    expect(formatWeights([20, null, 22])).toBe('20-—-22kg');
  });
});

describe('hasVaryingWeights', () => {
  it('detects different weights between sets', () => {
    expect(hasVaryingWeights(['20', '20', '20'])).toBe(false);
    expect(hasVaryingWeights(['20', '25', '30'])).toBe(true);
  });
});
