import { describe, expect, it } from 'vitest';
import {
  formatWeights,
  getWeights,
  hasVaryingWeights,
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

describe('getWeights', () => {
  it('returns the stored weights, one per set', () => {
    expect(getWeights({ sets: 3, weights: [23, 27, 32] })).toEqual([23, 27, 32]);
  });

  it('follows a changed number of sets', () => {
    expect(getWeights({ sets: 4, weights: [10, 12] })).toEqual([10, 12, 12, 12]);
    expect(getWeights({ sets: 2, weights: [10, 12, 14] })).toEqual([10, 12]);
  });

  it('treats missing weights as not set', () => {
    expect(getWeights({ sets: 3 })).toEqual([null, null, null]);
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
