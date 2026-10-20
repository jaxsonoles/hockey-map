// League tiers drive every league color in the app (timeline bars, chart
// markers, badges). 14 leagues are too many for distinct hues, so they fold
// into 6 tiers in a fixed, CVD-validated order (dataviz reference palette,
// dark steps, validated against the #1a1a19 surface). Never cycle or reorder.

export type LeagueTier = "nhl" | "euro-pro" | "minor-pro" | "college" | "chl" | "junior";

export const TIERS: { id: LeagueTier; label: string; color: string }[] = [
  { id: "nhl", label: "NHL", color: "#3987e5" },
  { id: "euro-pro", label: "European pro", color: "#d95926" },
  { id: "minor-pro", label: "Minor pro", color: "#199e70" },
  { id: "college", label: "College", color: "#c98500" },
  { id: "chl", label: "CHL", color: "#d55181" },
  { id: "junior", label: "Other junior", color: "#008300" },
];

const TIER_BY_LEAGUE: Record<string, LeagueTier> = {
  nhl: "nhl",
  khl: "euro-pro",
  shl: "euro-pro",
  liiga: "euro-pro",
  ahl: "minor-pro",
  echl: "minor-pro",
  ncaa: "college",
  ohl: "chl",
  whl: "chl",
  qmjhl: "chl",
  ushl: "junior",
  "j20-nationell": "junior",
  "u20-sm-sarja": "junior",
  mhl: "junior",
};

const NEUTRAL = "#898781";

export function leagueTier(leagueSlug: string): LeagueTier | null {
  return TIER_BY_LEAGUE[leagueSlug] ?? null;
}

export function leagueColor(leagueSlug: string): string {
  const tier = leagueTier(leagueSlug);
  return TIERS.find((t) => t.id === tier)?.color ?? NEUTRAL;
}

export function tierLabel(leagueSlug: string): string {
  const tier = leagueTier(leagueSlug);
  return TIERS.find((t) => t.id === tier)?.label ?? "Other";
}

/**
 * Position groups: 3 slots, the max that validates all-pairs (for scatter and
 * network nodes where any two colors can sit next to each other).
 */
export const POSITION_GROUPS = [
  { id: "F", label: "Forward", color: "#3987e5", positions: ["C", "LW", "RW"] },
  { id: "D", label: "Defense", color: "#d95926", positions: ["D"] },
  { id: "G", label: "Goalie", color: "#199e70", positions: ["G"] },
] as const;

export function positionGroup(position: string) {
  return POSITION_GROUPS.find((g) => (g.positions as readonly string[]).includes(position)) ?? POSITION_GROUPS[0];
}

/**
 * Compared-player series colors (compare page, timeline rows): up to 4
 * players, first four categorical slots in order.
 */
export const SERIES_COLORS = ["#3987e5", "#d95926", "#199e70", "#c98500"] as const;
