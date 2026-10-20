/**
 * NHL-equivalency (NHLe) translation factors: the share of a player's
 * points-per-game expected to carry over to the NHL. MOCK VALUES, loosely based
 * on publicly discussed estimates; replace them with a fitted model once real
 * Elite Prospects data is flowing.
 */
export const NHLE_FACTORS: Readonly<Record<string, number>> = {
  nhl: 1,
  khl: 0.77,
  shl: 0.57,
  liiga: 0.44,
  ahl: 0.39,
  ncaa: 0.21,
  echl: 0.15,
  ohl: 0.14,
  whl: 0.14,
  mhl: 0.13,
  qmjhl: 0.11,
  ushl: 0.11,
  "j20-nationell": 0.09,
  "u20-sm-sarja": 0.08,
};

export const NHL_SEASON_GAMES = 82;

export function nhleFactor(leagueSlug: string): number | null {
  return NHLE_FACTORS[leagueSlug] ?? null;
}

/** NHL-equivalent points over an 82-game season. Null for unknown leagues or 0 GP. */
export function toNhle(points: number, gamesPlayed: number, leagueSlug: string): number | null {
  const factor = nhleFactor(leagueSlug);
  if (factor === null || gamesPlayed <= 0) return null;
  return (points / gamesPlayed) * factor * NHL_SEASON_GAMES;
}
