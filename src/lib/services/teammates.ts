import type { DataProvider } from "@/lib/data/provider";
import type { LeagueRef, Player, PlayerRef, Position, Season, TeamRef } from "@/lib/types";

/** One team-season two players shared. */
export interface SharedStint {
  team: TeamRef;
  league: LeagueRef;
  season: Season;
}

export interface Teammate {
  player: PlayerRef;
  shared: SharedStint[];
}

export interface PathStep {
  player: PlayerRef;
  /** The stint linking this player to the previous step; null for the first step. */
  via: SharedStint | null;
}

export interface GraphNode {
  id: number;
  name: string;
  position: Position;
  nationality: string;
  /** Hops from the center player (0 = center). */
  depth: number;
}

export interface GraphLink {
  source: number;
  target: number;
  /** Number of team-seasons shared, which drives link strength and width. */
  weight: number;
  shared: SharedStint[];
}

export interface TeammateGraph {
  centerId: number;
  nodes: GraphNode[];
  links: GraphLink[];
  /** True when maxNodes cut the graph short. */
  truncated: boolean;
}

/** Everyone who shared a team-season with the player, most shared stints first. */
export async function getTeammates(provider: DataProvider, playerId: number): Promise<Teammate[]> {
  const rows = await provider.getPlayerStats(playerId);
  const byPlayer = new Map<number, Teammate>();
  const seenStints = new Set<string>();

  for (const row of rows) {
    const stintKey = `${row.team.id}|${row.season.slug}`;
    if (seenStints.has(stintKey)) continue;
    seenStints.add(stintKey);

    const roster = await provider.getTeamSeasonStats(row.team.id, row.season.slug);
    for (const mate of roster) {
      if (mate.player.id === playerId) continue;
      const entry = byPlayer.get(mate.player.id) ?? { player: mate.player, shared: [] };
      if (!entry.shared.some((s) => s.team.id === row.team.id && s.season.slug === row.season.slug)) {
        entry.shared.push({ team: row.team, league: row.league, season: row.season });
      }
      byPlayer.set(mate.player.id, entry);
    }
  }

  return [...byPlayer.values()].sort(
    (a, b) => b.shared.length - a.shared.length || a.player.name.localeCompare(b.player.name),
  );
}

/**
 * Shortest teammate chain between two players ("degrees of separation"),
 * found with a bidirectional BFS. Returns null if there is no path within maxDepth hops.
 */
export async function findTeammatePath(
  provider: DataProvider,
  fromId: number,
  toId: number,
  maxDepth = 6,
): Promise<PathStep[] | null> {
  const [from, to] = await provider.getPlayers([fromId, toId]);
  if (!from || !to || from.id !== fromId) return null;
  if (fromId === toId) return [{ player: ref(from), via: null }];

  const cache = new Map<number, Teammate[]>();
  const neighbours = async (id: number) => {
    let list = cache.get(id);
    if (!list) {
      list = await getTeammates(provider, id);
      cache.set(id, list);
    }
    return list;
  };

  // parent maps: playerId -> [previous playerId, stint linking them]
  type Parent = { prev: number; via: SharedStint } | null;
  const parentsA = new Map<number, Parent>([[fromId, null]]);
  const parentsB = new Map<number, Parent>([[toId, null]]);
  let frontierA = [fromId];
  let frontierB = [toId];
  const refs = new Map<number, PlayerRef>([
    [fromId, ref(from)],
    [toId, ref(to)],
  ]);

  for (let depth = 0; depth < maxDepth && frontierA.length && frontierB.length; depth++) {
    // Expand the smaller frontier.
    const expandA = frontierA.length <= frontierB.length;
    const frontier = expandA ? frontierA : frontierB;
    const parents = expandA ? parentsA : parentsB;
    const other = expandA ? parentsB : parentsA;
    const next: number[] = [];
    let meet: number | null = null;

    for (const id of frontier) {
      for (const mate of await neighbours(id)) {
        refs.set(mate.player.id, mate.player);
        if (parents.has(mate.player.id)) continue;
        parents.set(mate.player.id, { prev: id, via: mate.shared[0] });
        if (other.has(mate.player.id)) {
          meet = mate.player.id;
          break;
        }
        next.push(mate.player.id);
      }
      if (meet !== null) break;
    }

    if (meet !== null) return stitchPath(meet, parentsA, parentsB, refs);
    if (expandA) frontierA = next;
    else frontierB = next;
  }
  return null;
}

function stitchPath(
  meet: number,
  parentsA: Map<number, { prev: number; via: SharedStint } | null>,
  parentsB: Map<number, { prev: number; via: SharedStint } | null>,
  refs: Map<number, PlayerRef>,
): PathStep[] {
  // Walk from the meeting point back to `from`.
  const head: PathStep[] = [];
  let cursor: number | undefined = meet;
  const chainA: { id: number; via: SharedStint | null }[] = [];
  while (cursor !== undefined) {
    const parent = parentsA.get(cursor);
    chainA.push({ id: cursor, via: parent?.via ?? null });
    cursor = parent ? parent.prev : undefined;
  }
  chainA.reverse();
  for (const { id, via } of chainA) head.push({ player: refs.get(id)!, via });

  // Walk from the meeting point forward to `to`; each link belongs to the next player.
  let node = meet;
  let parent = parentsB.get(node);
  while (parent) {
    head.push({ player: refs.get(parent.prev)!, via: parent.via });
    node = parent.prev;
    parent = parentsB.get(node);
  }
  return head;
}

/**
 * Teammate network around a player, `depth` hops out (1 or 2 are practical).
 * Includes links between non-center nodes so clusters (same team, same era) are visible.
 */
export async function buildTeammateGraph(
  provider: DataProvider,
  centerId: number,
  { depth = 1, maxNodes = 150 }: { depth?: number; maxNodes?: number } = {},
): Promise<TeammateGraph | null> {
  const center = await provider.getPlayer(centerId);
  if (!center) return null;

  const depthOf = new Map<number, number>([[centerId, 0]]);
  const teammatesOf = new Map<number, Teammate[]>();
  let frontier = [centerId];
  let truncated = false;

  for (let d = 1; d <= depth && frontier.length; d++) {
    const next: number[] = [];
    for (const id of frontier) {
      const mates = await getTeammates(provider, id);
      teammatesOf.set(id, mates);
      for (const mate of mates) {
        if (depthOf.has(mate.player.id)) continue;
        if (depthOf.size >= maxNodes) {
          truncated = true;
          break;
        }
        depthOf.set(mate.player.id, d);
        next.push(mate.player.id);
      }
    }
    frontier = next;
  }

  // Links among all included nodes (outer ring needs its own teammate lists).
  for (const id of depthOf.keys()) {
    if (!teammatesOf.has(id)) teammatesOf.set(id, await getTeammates(provider, id));
  }
  const links: GraphLink[] = [];
  for (const [id, mates] of teammatesOf) {
    for (const mate of mates) {
      if (id < mate.player.id && depthOf.has(mate.player.id)) {
        links.push({ source: id, target: mate.player.id, weight: mate.shared.length, shared: mate.shared });
      }
    }
  }

  const players = await provider.getPlayers([...depthOf.keys()]);
  const nodes: GraphNode[] = players.map((p) => ({
    id: p.id,
    name: p.name,
    position: p.position,
    nationality: p.nationality,
    depth: depthOf.get(p.id)!,
  }));

  return { centerId, nodes, links, truncated };
}

function ref(p: Player): PlayerRef {
  return { id: p.id, name: p.name };
}
