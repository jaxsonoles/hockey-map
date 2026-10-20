import type {
  League,
  Paginated,
  Player,
  PlayerQuery,
  PlayerStatsRow,
  Team,
} from "@/lib/types";

/**
 * The only seam between the app and its data source. UI, services and analytics
 * depend on this interface, never on a concrete source. v1 ships MockProvider;
 * an EliteProspectsProvider (server-only, API key from env) will implement the
 * same contract.
 */
export interface DataProvider {
  listLeagues(): Promise<League[]>;
  listTeams(filter?: { league?: string }): Promise<Team[]>;
  getTeam(id: number): Promise<Team | null>;

  searchPlayers(query: PlayerQuery): Promise<Paginated<Player>>;
  getPlayer(id: number): Promise<Player | null>;
  getPlayers(ids: number[]): Promise<Player[]>;

  /** All stat rows for a player, oldest season first. */
  getPlayerStats(playerId: number): Promise<PlayerStatsRow[]>;
  /** All stat rows for one team in one season: the roster for that season. */
  getTeamSeasonStats(teamId: number, seasonSlug: string): Promise<PlayerStatsRow[]>;
  /** Stat rows for every player born in a given year (used for peer cohorts). */
  getStatsByBirthYear(birthYear: number): Promise<PlayerStatsRow[]>;
}
