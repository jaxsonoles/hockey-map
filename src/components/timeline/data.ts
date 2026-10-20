import "server-only";
import type { DataProvider } from "@/lib/data";
import type { LeagueRef, Player, Position, TeamRef } from "@/lib/types";
import { toNhle } from "@/lib/analytics/nhle";

export interface TimelineStint {
  team: TeamRef;
  league: LeagueRef;
  /** EP season slug, e.g. "2023-2024" */
  season: string;
  GP: number;
  G: number;
  A: number;
  PTS: number;
  W: number | null;
  SVP: number | null;
  GAA: number | null;
  nhle: number | null;
  /** Other selected players on the same team that season. */
  sharedWith: number[];
}

export interface TimelineRow {
  player: { id: number; name: string; position: Position };
  /** Stints keyed by season slug; two entries mean a mid-season move. */
  seasons: Record<string, TimelineStint[]>;
}

export interface TimelineOverlap {
  season: string;
  team: TeamRef;
  league: LeagueRef;
  playerIds: number[];
}

export interface TimelineData {
  /** Every season slug from the earliest to the latest stint, gaps included. */
  seasons: string[];
  rows: TimelineRow[];
  overlaps: TimelineOverlap[];
}

/** Known players for the given ids, in id order, capped. */
export async function resolvePlayers(provider: DataProvider, ids: number[], max: number): Promise<Player[]> {
  const found = new Map((await provider.getPlayers(ids)).map((p) => [p.id, p]));
  return ids.flatMap((id) => found.get(id) ?? []).slice(0, max);
}

export async function buildTimeline(provider: DataProvider, players: Player[]): Promise<TimelineData> {
  const statRows = await Promise.all(players.map((p) => provider.getPlayerStats(p.id)));

  const onTeam = new Map<string, { team: TeamRef; league: LeagueRef; season: string; ids: number[] }>();
  let minYear = Infinity;
  let maxYear = -Infinity;
  const rows: TimelineRow[] = players.map((player, i) => {
    const seasons: Record<string, TimelineStint[]> = {};
    for (const r of statRows[i]) {
      minYear = Math.min(minYear, r.season.startYear);
      maxYear = Math.max(maxYear, r.season.startYear);
      const s = r.regularStats;
      (seasons[r.season.slug] ??= []).push({
        team: r.team,
        league: r.league,
        season: r.season.slug,
        GP: s.GP,
        G: s.G,
        A: s.A,
        PTS: s.PTS,
        W: s.W ?? null,
        SVP: s.SVP ?? null,
        GAA: s.GAA ?? null,
        nhle: player.position === "G" ? null : toNhle(s.PTS, s.GP, r.league.slug),
        sharedWith: [],
      });
      const key = `${r.team.id}|${r.season.slug}`;
      const entry = onTeam.get(key) ?? { team: r.team, league: r.league, season: r.season.slug, ids: [] };
      if (!entry.ids.includes(player.id)) entry.ids.push(player.id);
      onTeam.set(key, entry);
    }
    return { player: { id: player.id, name: player.name, position: player.position }, seasons };
  });

  for (const row of rows) {
    for (const stints of Object.values(row.seasons)) {
      for (const st of stints) {
        const ids = onTeam.get(`${st.team.id}|${st.season}`)?.ids ?? [];
        st.sharedWith = ids.filter((id) => id !== row.player.id);
      }
    }
  }

  const overlaps = [...onTeam.values()]
    .filter((e) => e.ids.length >= 2)
    .map(({ team, league, season, ids }) => ({ team, league, season, playerIds: ids }))
    .sort((a, b) => a.season.localeCompare(b.season) || a.team.name.localeCompare(b.team.name));

  const seasons: string[] = [];
  for (let y = minYear; y <= maxYear; y++) seasons.push(`${y}-${y + 1}`);
  return { seasons, rows, overlaps };
}
