import type { LeagueRef, Player, PlayerStatsRow, Season, TeamRef } from "@/lib/types";
import { NHL_SEASON_GAMES, nhleFactor } from "./nhle";

export interface SeasonSummary {
  season: Season;
  /** Age during the season (season start year minus birth year). */
  age: number;
  teams: TeamRef[];
  leagues: LeagueRef[];
  GP: number;
  G: number;
  A: number;
  PTS: number;
  PIM: number;
  /** Raw points per game across every team that season. */
  ppg: number;
  /** GP-weighted NHL-equivalent points per 82 games; null if no league has a factor. */
  nhle: number | null;
}

export function birthYear(player: Pick<Player, "dateOfBirth">): number {
  return Number(player.dateOfBirth.slice(0, 4));
}

export function ageInSeason(player: Pick<Player, "dateOfBirth">, season: Pick<Season, "startYear">): number {
  return season.startYear - birthYear(player);
}

/**
 * Collapses a player's stat rows into one summary per season, merging
 * mid-season trades and multi-league seasons. Oldest season first.
 */
export function summarizeSeasons(player: Pick<Player, "dateOfBirth">, rows: PlayerStatsRow[]): SeasonSummary[] {
  const bySeason = new Map<string, PlayerStatsRow[]>();
  for (const row of rows) {
    const list = bySeason.get(row.season.slug) ?? [];
    list.push(row);
    bySeason.set(row.season.slug, list);
  }

  return [...bySeason.values()]
    .map((seasonRows) => {
      const season = seasonRows[0].season;
      let GP = 0, G = 0, A = 0, PTS = 0, PIM = 0;
      let nhlePoints = 0;
      let nhleGames = 0;
      for (const { regularStats: s, league } of seasonRows) {
        GP += s.GP;
        G += s.G;
        A += s.A;
        PTS += s.PTS;
        PIM += s.PIM;
        const factor = nhleFactor(league.slug);
        if (factor !== null && s.GP > 0) {
          nhlePoints += s.PTS * factor;
          nhleGames += s.GP;
        }
      }
      return {
        season,
        age: ageInSeason(player, season),
        teams: uniqueBy(seasonRows.map((r) => r.team), (t) => t.id),
        leagues: uniqueBy(seasonRows.map((r) => r.league), (l) => l.slug),
        GP,
        G,
        A,
        PTS,
        PIM,
        ppg: GP > 0 ? PTS / GP : 0,
        nhle: nhleGames > 0 ? (nhlePoints / nhleGames) * NHL_SEASON_GAMES : null,
      };
    })
    .sort((a, b) => a.season.startYear - b.season.startYear);
}

export function uniqueBy<T>(items: T[], key: (item: T) => string | number): T[] {
  const seen = new Set<string | number>();
  return items.filter((item) => {
    const k = key(item);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}
