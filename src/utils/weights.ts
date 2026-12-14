import type { ExerciseTemplate } from '../types';

/** One weight in kg per set. `null` means "not set". */
export type SetWeights = (number | null)[];

/** Parses "40", "6,25" or "" into a number (null when empty or invalid). */
export function parseWeight(text: string): number | null {
  const normalized = text.trim().replace(',', '.');
  if (normalized === '') return null;
  const value = Number(normalized);
  return Number.isFinite(value) && value >= 0 ? value : null;
}

/**
 * Resizes a list to `sets` entries: extra entries are dropped, and missing
 * ones repeat the last value (or `empty` when the list is empty).
 */
export function resizeWeights<T>(weights: T[], sets: number, empty: T): T[] {
  const size = Math.max(1, sets);
  if (weights.length === 0) return Array.from({ length: size }, () => empty);
  return Array.from(
    { length: size },
    (_, i) => weights[Math.min(i, weights.length - 1)],
  );
}

/**
 * Reads the legacy free-text weight: "40" means the same weight on every
 * set, "23-27-32" means one weight per set, "" means not set.
 */
export function parseLegacyWeight(
  text: string | undefined,
  sets: number,
): SetWeights {
  const parts = (text ?? '').trim().split('-').map(parseWeight);
  return resizeWeights(parts, sets, null);
}

/** Weights of an exercise, whether it uses the new list or the legacy text. */
export function getWeights(
  exercise: Pick<ExerciseTemplate, 'sets' | 'weights' | 'weight'>,
): SetWeights {
  if (Array.isArray(exercise.weights)) {
    return resizeWeights(exercise.weights, exercise.sets, null);
  }
  return parseLegacyWeight(exercise.weight, exercise.sets);
}

/** "—", "40kg" (same on every set) or "23-27-32kg". */
export function formatWeights(weights: SetWeights): string {
  if (weights.every((w) => w === null)) return '—';
  if (new Set(weights).size === 1) return `${weights[0]}kg`;
  return `${weights.map((w) => (w === null ? '—' : w)).join('-')}kg`;
}

/** True when not every set uses the same weight. */
export function hasVaryingWeights<T>(weights: T[]): boolean {
  return new Set(weights).size > 1;
}
