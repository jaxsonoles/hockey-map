import type { LeagueRef } from "@/lib/types";
import { uniqueBy, type SeasonSummary } from "./seasons";

export interface CareerSummary {
  seasons: number;
  GP: number;
  G: number;
  A: number;
  PTS: number;
  PIM: number;
  ppg: number;
  leagues: LeagueRef[];
  /** Season with the highest NHLe (minimum 10 GP), if any. */
  peak: SeasonSummary | null;
  /** NHLe of the most recent season with a value. */
  latestNhle: number | null;
}

export function careerSummary(seasons: SeasonSummary[]): CareerSummary {
  const totals = seasons.reduce(
    (acc, s) => ({ GP: acc.GP + s.GP, G: acc.G + s.G, A: acc.A + s.A, PTS: acc.PTS + s.PTS, PIM: acc.PIM + s.PIM }),
    { GP: 0, G: 0, A: 0, PTS: 0, PIM: 0 },
  );
  const rated = seasons.filter((s) => s.nhle !== null && s.GP >= 10);
  const peak = rated.reduce<SeasonSummary | null>((best, s) => (!best || s.nhle! > best.nhle! ? s : best), null);
  const latest = [...seasons].reverse().find((s) => s.nhle !== null);
  return {
    seasons: seasons.length,
    ...totals,
    ppg: totals.GP > 0 ? totals.PTS / totals.GP : 0,
    leagues: uniqueBy(seasons.flatMap((s) => s.leagues), (l) => l.slug),
    peak,
    latestNhle: latest?.nhle ?? null,
  };
}
