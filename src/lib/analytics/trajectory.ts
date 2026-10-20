import type { SeasonSummary } from "./seasons";

export interface CohortPoint {
  age: number;
  /** Number of cohort players with a season at this age. */
  count: number;
  mean: number;
  median: number;
  p25: number;
  p75: number;
}

/** Minimum games for a season to count toward cohort curves, to avoid tiny-sample spikes. */
export const MIN_COHORT_GP = 10;

/**
 * Builds the NHLe-by-age distribution for a peer cohort (e.g. everyone born in
 * the same year). Each inner array is one player's season summaries.
 */
export function cohortCurve(cohort: SeasonSummary[][]): CohortPoint[] {
  const byAge = new Map<number, number[]>();
  for (const seasons of cohort) {
    for (const s of seasons) {
      if (s.nhle === null || s.GP < MIN_COHORT_GP) continue;
      const list = byAge.get(s.age) ?? [];
      list.push(s.nhle);
      byAge.set(s.age, list);
    }
  }
  return [...byAge.entries()]
    .sort(([a], [b]) => a - b)
    .map(([age, values]) => {
      const sorted = [...values].sort((a, b) => a - b);
      return {
        age,
        count: sorted.length,
        mean: sorted.reduce((sum, v) => sum + v, 0) / sorted.length,
        median: quantile(sorted, 0.5),
        p25: quantile(sorted, 0.25),
        p75: quantile(sorted, 0.75),
      };
    });
}

/** Share of values strictly below `value`, as 0-100. Returns null for an empty list. */
export function percentileRank(value: number, values: number[]): number | null {
  if (values.length === 0) return null;
  const below = values.filter((v) => v < value).length;
  const equal = values.filter((v) => v === value).length;
  return ((below + equal / 2) / values.length) * 100;
}

/** Linear-interpolated quantile of an ascending-sorted array. */
export function quantile(sorted: number[], q: number): number {
  if (sorted.length === 0) return NaN;
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}
