// Domain types, shaped after Elite Prospects API v1 responses so the mock
// provider can be swapped for a real EP-backed provider without touching UI code.

export type Position = "C" | "LW" | "RW" | "D" | "G";
export type Shoots = "L" | "R";
export type LeagueLevel = "pro" | "minor-pro" | "junior" | "college";

export interface LeagueRef {
  slug: string;
  name: string;
}

export interface League extends LeagueRef {
  country: string;
  level: LeagueLevel;
}

export interface TeamRef {
  id: number;
  name: string;
}

export interface Team extends TeamRef {
  city: string;
  country: string;
  league: LeagueRef;
  /** NHL teams list their AHL affiliate, and AHL teams their parent club. */
  affiliateTeamId?: number | null;
}

export interface Season {
  /** EP format, e.g. "2023-2024" */
  slug: string;
  startYear: number;
  endYear: number;
}

export interface DraftSelection {
  year: number;
  round: number;
  overall: number;
  team: TeamRef;
}

export interface PlayerRef {
  id: number;
  name: string;
}

export interface Player extends PlayerRef {
  firstName: string;
  lastName: string;
  /** ISO date, YYYY-MM-DD */
  dateOfBirth: string;
  position: Position;
  shoots: Shoots;
  nationality: string;
  placeOfBirth: string;
  /** centimetres */
  height: number;
  /** kilograms */
  weight: number;
  imageUrl: string | null;
  draft: DraftSelection | null;
}

/** Skater fields are always present; goalie fields only for goalies. */
export interface StatLine {
  GP: number;
  G: number;
  A: number;
  PTS: number;
  PIM: number;
  PM: number | null;
  W?: number;
  L?: number;
  GAA?: number;
  SVP?: number;
}

/** One player-team-season row, matching EP's /player-stats shape. */
export interface PlayerStatsRow {
  id: string;
  player: PlayerRef;
  team: TeamRef;
  league: LeagueRef;
  season: Season;
  regularStats: StatLine;
  postseasonStats: StatLine | null;
}

export interface Paginated<T> {
  data: T[];
  total: number;
  offset: number;
  limit: number;
}

export interface PlayerQuery {
  q?: string;
  league?: string;
  teamId?: number;
  position?: Position;
  nationality?: string;
  birthYear?: number;
  offset?: number;
  limit?: number;
}
