import type { DataProvider } from "@/lib/data/provider";
import type { Player, PlayerRef, PlayerStatsRow } from "@/lib/types";
import { birthYear, summarizeSeasons, type SeasonSummary } from "@/lib/analytics/seasons";
import { careerSummary, type CareerSummary } from "@/lib/analytics/career";
import { cohortCurve, MIN_COHORT_GP, percentileRank, type CohortPoint } from "@/lib/analytics/trajectory";
import { getTeammates, type SharedStint } from "./teammates";

export interface PlayerProfile {
  player: Player;
  rows: PlayerStatsRow[];
  seasons: SeasonSummary[];
  career: CareerSummary;
}

export async function getPlayerProfile(provider: DataProvider, id: number): Promise<PlayerProfile | null> {
  const player = await provider.getPlayer(id);
  if (!player) return null;
  const rows = await provider.getPlayerStats(id);
  const seasons = summarizeSeasons(player, rows);
  return { player, rows, seasons, career: careerSummary(seasons) };
}

export interface TrajectoryPoint {
  age: number;
  season: string;
  nhle: number | null;
  ppg: number;
  GP: number;
  leagues: string[];
  /** Percentile (0-100) of this season's NHLe among same-birth-year peers at the same age. */
  cohortPercentile: number | null;
}

export interface DevelopmentTrajectory {
  player: Player;
  points: TrajectoryPoint[];
  cohort: CohortPoint[];
  cohortLabel: string;
  cohortSize: number;
}

/** A player's NHLe-by-age curve plotted against peers born in the same year. */
export async function getDevelopmentTrajectory(
  provider: DataProvider,
  id: number,
): Promise<DevelopmentTrajectory | null> {
  const player = await provider.getPlayer(id);
  if (!player) return null;
  const year = birthYear(player);
  const isGoalie = player.position === "G";

  const cohortRows = await provider.getStatsByBirthYear(year);
  const peerIds = [...new Set(cohortRows.map((r) => r.player.id))];
  const peers = (await provider.getPlayers(peerIds)).filter((p) => (p.position === "G") === isGoalie);
  const rowsByPlayer = groupBy(cohortRows, (r) => r.player.id);
  const peerSeasons = peers.map((p) => summarizeSeasons(p, rowsByPlayer.get(p.id) ?? []));

  const own = summarizeSeasons(player, rowsByPlayer.get(player.id) ?? (await provider.getPlayerStats(id)));
  const nhleAtAge = new Map<number, number[]>();
  for (const seasons of peerSeasons) {
    for (const s of seasons) {
      if (s.nhle === null || s.GP < MIN_COHORT_GP) continue;
      nhleAtAge.set(s.age, [...(nhleAtAge.get(s.age) ?? []), s.nhle]);
    }
  }

  return {
    player,
    points: own.map((s) => ({
      age: s.age,
      season: s.season.slug,
      nhle: s.nhle,
      ppg: s.ppg,
      GP: s.GP,
      leagues: s.leagues.map((l) => l.name),
      cohortPercentile: s.nhle === null ? null : percentileRank(s.nhle, nhleAtAge.get(s.age) ?? []),
    })),
    cohort: cohortCurve(peerSeasons),
    cohortLabel: `${year}-born ${isGoalie ? "goalies" : "skaters"}`,
    cohortSize: peers.length,
  };
}

export interface PlayerLink {
  a: PlayerRef;
  b: PlayerRef;
  shared: SharedStint[];
}

export interface CommonTeammate {
  player: PlayerRef;
  /** Which compared players this person played with. */
  with: number[];
}

export interface PlayerComparison {
  profiles: PlayerProfile[];
  /** Direct teammate relationships between the compared players. */
  links: PlayerLink[];
  /** People who played with at least two of the compared players. */
  commonTeammates: CommonTeammate[];
}

export async function comparePlayers(provider: DataProvider, ids: number[]): Promise<PlayerComparison> {
  const unique = [...new Set(ids)].slice(0, 4);
  const profiles = (await Promise.all(unique.map((id) => getPlayerProfile(provider, id)))).filter(
    (p): p is PlayerProfile => p !== null,
  );
  const compared = new Set(profiles.map((p) => p.player.id));

  const links: PlayerLink[] = [];
  const seenWith = new Map<number, { player: PlayerRef; with: Set<number> }>();
  for (const profile of profiles) {
    const id = profile.player.id;
    for (const mate of await getTeammates(provider, id)) {
      if (compared.has(mate.player.id)) {
        if (id < mate.player.id) {
          links.push({ a: { id, name: profile.player.name }, b: mate.player, shared: mate.shared });
        }
        continue;
      }
      const entry = seenWith.get(mate.player.id) ?? { player: mate.player, with: new Set<number>() };
      entry.with.add(id);
      seenWith.set(mate.player.id, entry);
    }
  }

  const commonTeammates = [...seenWith.values()]
    .filter((e) => e.with.size >= 2)
    .map((e) => ({ player: e.player, with: [...e.with] }))
    .sort((a, b) => b.with.length - a.with.length || a.player.name.localeCompare(b.player.name));

  return { profiles, links, commonTeammates };
}

function groupBy<T, K>(items: T[], key: (item: T) => K): Map<K, T[]> {
  const map = new Map<K, T[]>();
  for (const item of items) {
    const k = key(item);
    const list = map.get(k);
    if (list) list.push(item);
    else map.set(k, [item]);
  }
  return map;
}
