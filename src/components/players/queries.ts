import "server-only";
import type { DataProvider } from "@/lib/data/provider";
import type { LeagueRef, Player, PlayerStatsRow, Position, TeamRef } from "@/lib/types";
import { summarizeSeasons } from "@/lib/analytics/seasons";
import { careerSummary } from "@/lib/analytics/career";

/** The season the mock data treats as "now". */
export const CURRENT_SEASON = { slug: "2025-2026", startYear: 2025 };

export const POSITIONS: Position[] = ["C", "LW", "RW", "D", "G"];

export async function allPlayers(provider: DataProvider): Promise<Player[]> {
  const out: Player[] = [];
  for (let offset = 0; ; offset += 100) {
    const page = await provider.searchPlayers({ offset, limit: 100 });
    out.push(...page.data);
    if (page.data.length === 0 || out.length >= page.total) return out;
  }
}

export interface PlayerSummaryRow {
  player: Player;
  latestTeam: TeamRef | null;
  latestLeague: LeagueRef | null;
  GP: number;
  PTS: number;
  peakNhle: number | null;
}

export async function summarizePlayer(provider: DataProvider, player: Player): Promise<PlayerSummaryRow> {
  const rows = await provider.getPlayerStats(player.id);
  const career = careerSummary(summarizeSeasons(player, rows));
  const last = rows.at(-1);
  return {
    player,
    latestTeam: last?.team ?? null,
    latestLeague: last?.league ?? null,
    GP: career.GP,
    PTS: career.PTS,
    peakNhle: career.peak?.nhle ?? null,
  };
}

export interface Prospect {
  player: Player;
  age: number;
  league: LeagueRef;
  ppg: number;
  nhle: number;
}

/** Skaters aged 20 or under in the current season, ranked by that season's NHLe (min 10 GP). */
export async function topProspects(provider: DataProvider, limit = 10): Promise<Prospect[]> {
  const players = (await allPlayers(provider)).filter((p) => p.position !== "G");
  const prospects: Prospect[] = [];
  for (const player of players) {
    const rows = await provider.getPlayerStats(player.id);
    const latest = summarizeSeasons(player, rows).at(-1);
    if (!latest || latest.season.slug !== CURRENT_SEASON.slug) continue;
    if (latest.age > 20 || latest.GP < 10 || latest.nhle === null) continue;
    const lastRow = rows.filter((r) => r.season.slug === CURRENT_SEASON.slug).at(-1)!;
    prospects.push({ player, age: latest.age, league: lastRow.league, ppg: latest.ppg, nhle: latest.nhle });
  }
  return prospects.sort((a, b) => b.nhle - a.nhle).slice(0, limit);
}

/** GP-weighted save percentage and GAA for a set of goalie rows (regular season). */
export function goalieTotals(rows: PlayerStatsRow[]) {
  let GP = 0, W = 0, svp = 0, gaa = 0, rated = 0;
  for (const { regularStats: s } of rows) {
    GP += s.GP;
    W += s.W ?? 0;
    if (s.SVP !== undefined && s.GAA !== undefined && s.GP > 0) {
      svp += s.SVP * s.GP;
      gaa += s.GAA * s.GP;
      rated += s.GP;
    }
  }
  return { GP, W, svp: rated ? svp / rated : null, gaa: rated ? gaa / rated : null };
}
