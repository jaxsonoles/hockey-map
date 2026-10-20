import type {
  League,
  Paginated,
  Player,
  PlayerQuery,
  PlayerStatsRow,
  Team,
} from "@/lib/types";
import type { DataProvider } from "./provider";
import leaguesJson from "./mock/leagues.json";
import teamsJson from "./mock/teams.json";
import playersJson from "./mock/players.json";
import statsJson from "./mock/player-stats.json";

const DEFAULT_LIMIT = 25;
const MAX_LIMIT = 100;

const normalize = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

const bySeason = (a: PlayerStatsRow, b: PlayerStatsRow) =>
  a.season.startYear - b.season.startYear || a.id.localeCompare(b.id);

export class MockProvider implements DataProvider {
  private readonly leagues: League[];
  private readonly teams: Team[];
  private readonly players: Player[];
  private readonly teamById = new Map<number, Team>();
  private readonly playerById = new Map<number, Player>();
  private readonly statsByPlayer = new Map<number, PlayerStatsRow[]>();
  private readonly statsByTeamSeason = new Map<string, PlayerStatsRow[]>();

  constructor(
    data = {
      leagues: leaguesJson as League[],
      teams: teamsJson as Team[],
      players: playersJson as Player[],
      stats: statsJson as PlayerStatsRow[],
    },
  ) {
    this.leagues = data.leagues;
    this.teams = data.teams;
    this.players = [...data.players].sort((a, b) => a.lastName.localeCompare(b.lastName));
    for (const t of this.teams) this.teamById.set(t.id, t);
    for (const p of this.players) this.playerById.set(p.id, p);
    for (const row of [...data.stats].sort(bySeason)) {
      push(this.statsByPlayer, row.player.id, row);
      push(this.statsByTeamSeason, `${row.team.id}|${row.season.slug}`, row);
    }
  }

  async listLeagues() {
    return this.leagues;
  }

  async listTeams(filter?: { league?: string }) {
    return filter?.league ? this.teams.filter((t) => t.league.slug === filter.league) : this.teams;
  }

  async getTeam(id: number) {
    return this.teamById.get(id) ?? null;
  }

  async searchPlayers(query: PlayerQuery): Promise<Paginated<Player>> {
    const offset = Math.max(0, query.offset ?? 0);
    const limit = Math.min(MAX_LIMIT, Math.max(1, query.limit ?? DEFAULT_LIMIT));
    const q = query.q ? normalize(query.q.trim()) : "";

    const matches = this.players.filter((p) => {
      if (q && !normalize(p.name).includes(q)) return false;
      if (query.position && p.position !== query.position) return false;
      if (query.nationality && p.nationality !== query.nationality) return false;
      if (query.birthYear && Number(p.dateOfBirth.slice(0, 4)) !== query.birthYear) return false;
      if (query.league || query.teamId) {
        const rows = this.statsByPlayer.get(p.id) ?? [];
        if (query.league && !rows.some((r) => r.league.slug === query.league)) return false;
        if (query.teamId && !rows.some((r) => r.team.id === query.teamId)) return false;
      }
      return true;
    });

    return { data: matches.slice(offset, offset + limit), total: matches.length, offset, limit };
  }

  async getPlayer(id: number) {
    return this.playerById.get(id) ?? null;
  }

  async getPlayers(ids: number[]) {
    return ids.map((id) => this.playerById.get(id)).filter((p): p is Player => !!p);
  }

  async getPlayerStats(playerId: number) {
    return this.statsByPlayer.get(playerId) ?? [];
  }

  async getTeamSeasonStats(teamId: number, seasonSlug: string) {
    return this.statsByTeamSeason.get(`${teamId}|${seasonSlug}`) ?? [];
  }

  async getStatsByBirthYear(birthYear: number) {
    return this.players
      .filter((p) => Number(p.dateOfBirth.slice(0, 4)) === birthYear)
      .flatMap((p) => this.statsByPlayer.get(p.id) ?? []);
  }
}

function push<K, V>(map: Map<K, V[]>, key: K, value: V) {
  const list = map.get(key);
  if (list) list.push(value);
  else map.set(key, [value]);
}
