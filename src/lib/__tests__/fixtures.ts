import type { League, Player, PlayerStatsRow, Team } from "@/lib/types";
import { MockProvider } from "@/lib/data/mock-provider";

// A tiny hand-built world:
//   Ava and Ben were OHL teammates (London, 2020-21).
//   Ben and Cal were AHL teammates (Toronto Marlies, 2022-23).
//   Cal and Dee were NHL teammates (Toronto, 2024-25).
//   Eli never shared a team with anyone.
// So Ava -> Dee is 3 hops: Ava -> Ben -> Cal -> Dee.

export const leagues: League[] = [
  { slug: "ohl", name: "OHL", country: "Canada", level: "junior" },
  { slug: "ahl", name: "AHL", country: "USA/Canada", level: "minor-pro" },
  { slug: "nhl", name: "NHL", country: "USA/Canada", level: "pro" },
];

const team = (id: number, name: string, league: League): Team => ({
  id,
  name,
  city: name.split(" ")[0],
  country: "Canada",
  league: { slug: league.slug, name: league.name },
});
export const teams: Team[] = [
  team(1, "London Knights", leagues[0]),
  team(2, "Ottawa 67's", leagues[0]),
  team(3, "Toronto Marlies", leagues[1]),
  team(4, "Toronto Maple Leafs", leagues[2]),
];

const player = (id: number, first: string, born: number, position: Player["position"] = "C"): Player => ({
  id,
  name: `${first} Test`,
  firstName: first,
  lastName: "Test",
  dateOfBirth: `${born}-03-01`,
  position,
  shoots: "L",
  nationality: "Canada",
  placeOfBirth: "Toronto, ON",
  height: 185,
  weight: 85,
  imageUrl: null,
  draft: null,
});
export const players: Player[] = [
  player(1, "Ava", 2003),
  player(2, "Ben", 2003),
  player(3, "Cal", 2002, "D"),
  player(4, "Dee", 2000),
  player(5, "Eli", 2003),
];

const row = (playerId: number, teamId: number, startYear: number, GP: number, PTS: number): PlayerStatsRow => {
  const p = players.find((x) => x.id === playerId)!;
  const t = teams.find((x) => x.id === teamId)!;
  const G = Math.floor(PTS / 2);
  return {
    id: `${playerId}-${teamId}-${startYear}`,
    player: { id: p.id, name: p.name },
    team: { id: t.id, name: t.name },
    league: t.league,
    season: { slug: `${startYear}-${startYear + 1}`, startYear, endYear: startYear + 1 },
    regularStats: { GP, G, A: PTS - G, PTS, PIM: 10, PM: 0 },
    postseasonStats: null,
  };
};
export const stats: PlayerStatsRow[] = [
  row(1, 1, 2020, 60, 60), // Ava, London
  row(2, 1, 2020, 50, 25), // Ben, London (teammate of Ava)
  row(2, 3, 2022, 70, 35), // Ben, Marlies
  row(3, 3, 2022, 40, 10), // Cal, Marlies (teammate of Ben)
  row(3, 4, 2024, 82, 20), // Cal, Leafs
  row(4, 4, 2024, 82, 41), // Dee, Leafs (teammate of Cal)
  row(5, 2, 2020, 60, 30), // Eli, Ottawa: alone
  // Ava traded mid-season 2021-22: two rows in the same season
  row(1, 1, 2021, 30, 45),
  row(1, 2, 2021, 30, 15),
];

export const makeProvider = () => new MockProvider({ leagues, teams, players, stats });
