import type { Spread } from "@/behaviour/types/behaviour.types";

/**
 * The median of the values; 0 for none.
 *
 * @example
 * median([3, 1, 2]); // 2
 */
export function median(values: readonly number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? ((sorted[middle - 1] ?? 0) + (sorted[middle] ?? 0)) / 2
    : (sorted[middle] ?? 0);
}

/**
 * The median and the median absolute deviation (a spread measure robust to single outliers, such as
 * one long pause), both rounded to 0.1.
 *
 * @example
 * spreadOf([100, 110, 90, 400]); // { median: 105, spread: 10 }
 */
export function spreadOf(values: readonly number[]): Spread {
  const middle = median(values);
  const deviation = median(values.map((value) => Math.abs(value - middle)));
  return { median: Math.round(middle * 10) / 10, spread: Math.round(deviation * 10) / 10 };
}
