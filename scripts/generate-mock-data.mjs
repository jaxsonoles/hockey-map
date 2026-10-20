// Generates deterministic mock data shaped like Elite Prospects API responses.
// Usage: npm run mock:gen   (writes JSON into src/lib/data/mock/)
//
// Players follow realistic development pipelines (CHL -> AHL -> NHL,
// USHL -> NCAA -> pro, J20 -> SHL, MHL -> KHL, ...) and stay on a small pool of
// teams, so careers overlap and produce a dense teammate graph.

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "src", "lib", "data", "mock");
const SEED = 20261019;
const PLAYER_COUNT = 220;
const LAST_SEASON_START = 2025; // 2025-2026 is the last completed season

// ---------------------------------------------------------------- PRNG
let state = SEED;
function rand() {
  state |= 0;
  state = (state + 0x6d2b79f5) | 0;
  let t = Math.imul(state ^ (state >>> 15), 1 | state);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const between = (min, max) => min + rand() * (max - min);
const int = (min, max) => Math.floor(between(min, max + 1));
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const chance = (p) => rand() < p;
const gauss = () => {
  const u = 1 - rand();
  const v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
};
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const round = (x, d = 0) => Math.round(x * 10 ** d) / 10 ** d;

// ---------------------------------------------------------------- leagues
// scale: points-per-game multiplier for an average skater; maxGP: schedule length
const LEAGUES = [
  { slug: "nhl", name: "NHL", country: "USA/Canada", level: "pro", scale: 0.42, maxGP: 82 },
  { slug: "ahl", name: "AHL", country: "USA/Canada", level: "minor-pro", scale: 0.62, maxGP: 72 },
  { slug: "echl", name: "ECHL", country: "USA", level: "minor-pro", scale: 0.75, maxGP: 72 },
  { slug: "khl", name: "KHL", country: "Russia", level: "pro", scale: 0.55, maxGP: 68 },
  { slug: "shl", name: "SHL", country: "Sweden", level: "pro", scale: 0.55, maxGP: 52 },
  { slug: "liiga", name: "Liiga", country: "Finland", level: "pro", scale: 0.6, maxGP: 60 },
  { slug: "ncaa", name: "NCAA", country: "USA", level: "college", scale: 0.85, maxGP: 38 },
  { slug: "ohl", name: "OHL", country: "Canada", level: "junior", scale: 1.05, maxGP: 68 },
  { slug: "whl", name: "WHL", country: "Canada", level: "junior", scale: 1.05, maxGP: 68 },
  { slug: "qmjhl", name: "QMJHL", country: "Canada", level: "junior", scale: 1.1, maxGP: 64 },
  { slug: "ushl", name: "USHL", country: "USA", level: "junior", scale: 0.9, maxGP: 62 },
  { slug: "j20-nationell", name: "J20 Nationell", country: "Sweden", level: "junior", scale: 1.05, maxGP: 42 },
  { slug: "u20-sm-sarja", name: "U20 SM-sarja", country: "Finland", level: "junior", scale: 1.0, maxGP: 46 },
  { slug: "mhl", name: "MHL", country: "Russia", level: "junior", scale: 0.95, maxGP: 60 },
];
const leagueBySlug = Object.fromEntries(LEAGUES.map((l) => [l.slug, l]));

// [name, city, country]
const TEAM_NAMES = {
  nhl: [
    ["Toronto Maple Leafs", "Toronto", "Canada"],
    ["Edmonton Oilers", "Edmonton", "Canada"],
    ["Montréal Canadiens", "Montréal", "Canada"],
    ["Boston Bruins", "Boston", "USA"],
    ["Chicago Blackhawks", "Chicago", "USA"],
    ["Colorado Avalanche", "Denver", "USA"],
    ["Tampa Bay Lightning", "Tampa", "USA"],
    ["Vancouver Canucks", "Vancouver", "Canada"],
  ],
  ahl: [
    ["Toronto Marlies", "Toronto", "Canada"],
    ["Bakersfield Condors", "Bakersfield", "USA"],
    ["Laval Rocket", "Laval", "Canada"],
    ["Providence Bruins", "Providence", "USA"],
    ["Rockford IceHogs", "Rockford", "USA"],
    ["Colorado Eagles", "Loveland", "USA"],
    ["Syracuse Crunch", "Syracuse", "USA"],
    ["Abbotsford Canucks", "Abbotsford", "Canada"],
  ],
  echl: [
    ["Newfoundland Growlers", "St. John's", "Canada"],
    ["Fort Wayne Komets", "Fort Wayne", "USA"],
    ["Idaho Steelheads", "Boise", "USA"],
  ],
  khl: [
    ["SKA St. Petersburg", "St. Petersburg", "Russia"],
    ["CSKA Moscow", "Moscow", "Russia"],
    ["Ak Bars Kazan", "Kazan", "Russia"],
  ],
  shl: [
    ["Frölunda HC", "Gothenburg", "Sweden"],
    ["Skellefteå AIK", "Skellefteå", "Sweden"],
    ["Djurgårdens IF", "Stockholm", "Sweden"],
    ["Färjestad BK", "Karlstad", "Sweden"],
  ],
  liiga: [
    ["Tappara", "Tampere", "Finland"],
    ["HIFK", "Helsinki", "Finland"],
    ["Kärpät", "Oulu", "Finland"],
  ],
  ncaa: [
    ["Boston University", "Boston", "USA"],
    ["University of Michigan", "Ann Arbor", "USA"],
    ["University of Denver", "Denver", "USA"],
    ["University of Minnesota", "Minneapolis", "USA"],
    ["Boston College", "Chestnut Hill", "USA"],
    ["University of North Dakota", "Grand Forks", "USA"],
  ],
  ohl: [
    ["London Knights", "London", "Canada"],
    ["Ottawa 67's", "Ottawa", "Canada"],
    ["Kitchener Rangers", "Kitchener", "Canada"],
    ["Saginaw Spirit", "Saginaw", "USA"],
    ["Oshawa Generals", "Oshawa", "Canada"],
  ],
  whl: [
    ["Everett Silvertips", "Everett", "USA"],
    ["Portland Winterhawks", "Portland", "USA"],
    ["Medicine Hat Tigers", "Medicine Hat", "Canada"],
    ["Moose Jaw Warriors", "Moose Jaw", "Canada"],
    ["Kelowna Rockets", "Kelowna", "Canada"],
  ],
  qmjhl: [
    ["Rimouski Océanic", "Rimouski", "Canada"],
    ["Halifax Mooseheads", "Halifax", "Canada"],
    ["Drummondville Voltigeurs", "Drummondville", "Canada"],
    ["Moncton Wildcats", "Moncton", "Canada"],
  ],
  ushl: [
    ["Chicago Steel", "Geneva", "USA"],
    ["Sioux Falls Stampede", "Sioux Falls", "USA"],
    ["Tri-City Storm", "Kearney", "USA"],
    ["Youngstown Phantoms", "Boardman", "USA"],
  ],
  "j20-nationell": [
    ["Frölunda HC J20", "Gothenburg", "Sweden"],
    ["Skellefteå AIK J20", "Skellefteå", "Sweden"],
    ["Djurgårdens IF J20", "Stockholm", "Sweden"],
  ],
  "u20-sm-sarja": [
    ["Tappara U20", "Tampere", "Finland"],
    ["HIFK U20", "Helsinki", "Finland"],
  ],
  mhl: [
    ["SKA-1946", "St. Petersburg", "Russia"],
    ["Krasnaya Armiya", "Moscow", "Russia"],
  ],
};

let nextTeamId = 1000;
const teams = [];
const teamsByLeague = {};
for (const league of LEAGUES) {
  teamsByLeague[league.slug] = TEAM_NAMES[league.slug].map(([name, city, country]) => {
    const team = {
      id: nextTeamId++,
      name,
      city,
      country,
      league: { slug: league.slug, name: league.name },
      affiliateTeamId: null,
    };
    teams.push(team);
    return team;
  });
}
// NHL <-> AHL affiliations (index-aligned above)
teamsByLeague.nhl.forEach((nhlTeam, i) => {
  const ahlTeam = teamsByLeague.ahl[i];
  nhlTeam.affiliateTeamId = ahlTeam.id;
  ahlTeam.affiliateTeamId = nhlTeam.id;
});
const teamById = Object.fromEntries(teams.map((t) => [t.id, t]));

// ---------------------------------------------------------------- names
const NAMES = {
  CAN: {
    first: ["Connor", "Mason", "Tyler", "Brayden", "Cole", "Logan", "Owen", "Nathan", "Dylan", "Jake", "Evan", "Ryan", "Liam", "Carter", "Gavin", "Brady", "Jordan", "Noah", "Shane", "Mathieu", "Alexis", "Samuel"],
    last: ["MacDonald", "Tremblay", "Gagnon", "Campbell", "Robertson", "Fraser", "Lambert", "Bouchard", "Henderson", "Sutter", "Morrison", "Stewart", "Gauthier", "Pelletier", "Hughes", "McKenzie", "Bennett", "Lafrenière", "Côté", "Dubois", "Murray", "Tkachuk"],
    places: ["Toronto, ON", "Calgary, AB", "Winnipeg, MB", "Québec City, QC", "Halifax, NS", "Saskatoon, SK", "Kelowna, BC", "Ottawa, ON", "Sudbury, ON"],
  },
  USA: {
    first: ["Jack", "Brock", "Trevor", "Zach", "Matthew", "Quinn", "Cutter", "Luke", "Ethan", "Austin", "Drew", "Chase", "Will", "Hunter", "Cam", "Riley", "Jimmy", "Tanner"],
    last: ["Miller", "Johnson", "Anderson", "Peterson", "Sullivan", "Fitzgerald", "Kelly", "Larson", "O'Connor", "Hanson", "Walsh", "Brennan", "Kowalski", "Schmidt", "Reilly", "Duncan", "Carlson", "Nolan"],
    places: ["Boston, MA", "Minneapolis, MN", "Detroit, MI", "Chicago, IL", "Buffalo, NY", "Grand Forks, ND", "Scottsdale, AZ", "Plymouth, MI"],
  },
  SWE: {
    first: ["Elias", "Lucas", "Oscar", "William", "Isak", "Filip", "Hugo", "Viktor", "Rasmus", "Adam", "Anton", "Albin", "Leo", "Noel"],
    last: ["Lindqvist", "Andersson", "Pettersson", "Karlsson", "Nylander", "Forsberg", "Hedman", "Lundström", "Ekholm", "Sandin", "Nilsson", "Bergström", "Holm", "Öhgren"],
    places: ["Stockholm, SWE", "Gothenburg, SWE", "Skellefteå, SWE", "Karlstad, SWE", "Malmö, SWE", "Umeå, SWE"],
  },
  FIN: {
    first: ["Aleksander", "Kasperi", "Eetu", "Joel", "Patrik", "Mikko", "Aatu", "Rasmus", "Juuso", "Konsta", "Oliver", "Niko"],
    last: ["Barkov", "Laine", "Heiskanen", "Aho", "Rantanen", "Granlund", "Kakko", "Lundell", "Puljujärvi", "Määttä", "Virtanen", "Korhonen"],
    places: ["Helsinki, FIN", "Tampere, FIN", "Oulu, FIN", "Turku, FIN", "Espoo, FIN"],
  },
  RUS: {
    first: ["Nikita", "Kirill", "Artemi", "Ivan", "Andrei", "Pavel", "Dmitri", "Yegor", "Matvei", "Danila", "Ilya", "Vasili"],
    last: ["Kucherov", "Kaprizov", "Panarin", "Demidov", "Michkov", "Zadorov", "Sorokin", "Shesterkin", "Romanov", "Fedotov", "Svechnikov", "Morozov"],
    places: ["Moscow, RUS", "St. Petersburg, RUS", "Kazan, RUS", "Yaroslavl, RUS", "Omsk, RUS"],
  },
  CZE: {
    first: ["David", "Jakub", "Tomáš", "Ondřej", "Martin", "Filip", "Matěj", "Radek"],
    last: ["Pastrňák", "Hertl", "Nečas", "Zacha", "Voráček", "Kubalík", "Hronek", "Blümel"],
    places: ["Prague, CZE", "Brno, CZE", "Pardubice, CZE", "Liberec, CZE"],
  },
};
const NATIONALITY_WEIGHTS = [
  ["CAN", 0.38],
  ["USA", 0.26],
  ["SWE", 0.12],
  ["FIN", 0.09],
  ["RUS", 0.09],
  ["CZE", 0.06],
];
function pickNationality() {
  let r = rand();
  for (const [nat, w] of NATIONALITY_WEIGHTS) {
    if ((r -= w) < 0) return nat;
  }
  return "CAN";
}

const NATIONALITY_LABEL = { CAN: "Canada", USA: "USA", SWE: "Sweden", FIN: "Finland", RUS: "Russia", CZE: "Czechia" };

// ---------------------------------------------------------------- careers
const usedNames = new Set();
function makeName(nat) {
  const pool = NAMES[nat];
  for (let i = 0; i < 50; i++) {
    const first = pick(pool.first);
    const last = pick(pool.last);
    if (!usedNames.has(`${first} ${last}`)) {
      usedNames.add(`${first} ${last}`);
      return [first, last];
    }
  }
  const first = pick(pool.first);
  const last = `${pick(pool.last)}-${pick(pool.last)}`;
  usedNames.add(`${first} ${last}`);
  return [first, last];
}

function pickPosition() {
  const r = rand();
  if (r < 0.1) return "G";
  if (r < 0.43) return "D";
  if (r < 0.63) return "C";
  if (r < 0.82) return "LW";
  return "RW";
}

/** Returns the league slug a player plays in at a given age, or null if out of hockey. */
function leagueForAge(p, age) {
  const t = p.talent;
  switch (p.path) {
    case "chl":
      if (age <= 19) return p.juniorLeague;
      if (age === 20 && t < 0.62) return chance(0.6) ? p.juniorLeague : "ahl";
      return proLeague(p, age, "na");
    case "ushl-ncaa":
      if (age <= 18) return "ushl";
      if (age <= 21 + (t > 0.75 ? -1 : 0)) return "ncaa";
      return proLeague(p, age, "na");
    case "swe":
      if (age <= 18) return "j20-nationell";
      if (age <= 20 || t < 0.6) return "shl";
      return proLeague(p, age, "na");
    case "fin":
      if (age <= 18) return "u20-sm-sarja";
      if (age <= 20 || t < 0.6) return "liiga";
      return proLeague(p, age, "na");
    case "rus":
      if (age <= 18) return "mhl";
      if (age <= 21 || t < 0.68) return "khl";
      return proLeague(p, age, "na");
    default:
      return null;
  }
}

function proLeague(p, age) {
  const t = p.talent;
  if (p.proStartAge === undefined) p.proStartAge = age;
  const yearsPro = age - p.proStartAge;
  if (t > 0.78) return "nhl";
  if (t > 0.58) return yearsPro < (t > 0.68 ? 1 : 2) ? "ahl" : "nhl";
  if (t > 0.4) {
    if (p.europeanExit && yearsPro >= 3) return p.europeanExit;
    return yearsPro >= 3 && chance(0.25) ? "nhl" : "ahl";
  }
  if (t > 0.25) return yearsPro < 1 ? "ahl" : chance(0.5) ? "echl" : "ahl";
  return "echl";
}

function teamFor(p, leagueSlug) {
  const pool = teamsByLeague[leagueSlug];
  const prev = p.currentTeamByLeague[leagueSlug];
  if (prev && chance(0.78)) return prev;
  let team;
  if (leagueSlug === "nhl" && p.draft && !p.currentTeamByLeague.nhl && chance(0.7)) {
    team = teamById[p.draft.team.id];
  } else if (leagueSlug === "ahl" && p.draft && !prev && chance(0.75)) {
    team = teamById[teamById[p.draft.team.id].affiliateTeamId];
  } else if (leagueSlug === "nhl" && p.currentTeamByLeague.ahl && !prev && chance(0.65)) {
    team = teamById[p.currentTeamByLeague.ahl.affiliateTeamId];
  } else {
    team = pick(pool);
  }
  p.currentTeamByLeague[leagueSlug] = team;
  return team;
}

function ageFactor(age) {
  const curve = { 16: 0.62, 17: 0.78, 18: 0.92, 19: 1.02, 20: 1.08, 21: 1.12, 22: 1.15, 23: 1.18, 24: 1.2 };
  if (age <= 16) return curve[16];
  if (age <= 24) return curve[age];
  if (age <= 28) return 1.2;
  return 1.2 - (age - 28) * 0.04;
}

function skaterLine(p, league, age, gpShare) {
  const posFactor = p.position === "D" ? 0.5 : p.position === "C" ? 1.05 : 1;
  const ppg = clamp(
    league.scale * (0.25 + 1.55 * p.talent) * ageFactor(age) * posFactor * (1 + gauss() * 0.14),
    0.02,
    2.6,
  );
  const GP = Math.max(3, Math.round(league.maxGP * gpShare));
  const PTS = Math.round(ppg * GP);
  const goalShare = clamp((p.position === "D" ? 0.24 : 0.42) + gauss() * 0.07, 0.08, 0.65);
  const G = Math.round(PTS * goalShare);
  return {
    GP,
    G,
    A: PTS - G,
    PTS,
    PIM: Math.round(GP * between(0.15, 1.1)),
    PM: Math.round(gauss() * 8 + (p.talent - 0.45) * 20),
  };
}

function goalieLine(p, league, age, gpShare) {
  const GP = Math.max(2, Math.round(league.maxGP * gpShare * between(0.35, 0.8)));
  const levelAdj = league.level === "junior" ? -0.008 : league.level === "college" ? -0.004 : 0;
  const SVP = round(clamp(0.885 + 0.04 * p.talent + levelAdj + (ageFactor(age) - 1) * 0.02 + gauss() * 0.007, 0.86, 0.94), 3);
  const GAA = round(clamp(3.5 - 1.6 * p.talent - (ageFactor(age) - 1) + gauss() * 0.25, 1.5, 4.5), 2);
  const W = Math.round(GP * clamp(0.35 + p.talent * 0.35 + gauss() * 0.08, 0.15, 0.8));
  return { GP, G: 0, A: int(0, 2), PTS: 0, PIM: int(0, 6), PM: null, W, L: GP - W, GAA, SVP };
}
// goalie PTS = A
function fixGoaliePts(line) {
  line.PTS = line.G + line.A;
  return line;
}

const players = [];
const stats = [];
let nextPlayerId = 100000;

for (let i = 0; i < PLAYER_COUNT; i++) {
  const nat = pickNationality();
  const [firstName, lastName] = makeName(nat);
  const birthYear = int(1996, 2009);
  const month = int(1, 12);
  const day = int(1, 28);
  const position = pickPosition();
  const talent = clamp(0.48 + gauss() * 0.2, 0.02, 0.99);

  let path;
  let juniorLeague = null;
  if (nat === "CAN") path = "chl";
  else if (nat === "USA") path = chance(0.65) ? "ushl-ncaa" : "chl";
  else if (nat === "SWE") path = chance(0.8) ? "swe" : "chl";
  else if (nat === "FIN") path = chance(0.8) ? "fin" : "chl";
  else if (nat === "RUS") path = chance(0.7) ? "rus" : "chl";
  else path = "chl";
  if (path === "chl") {
    juniorLeague = nat === "CAN" && chance(0.3) ? "qmjhl" : chance(0.5) ? "ohl" : "whl";
  }
  const europeanExit = { SWE: "shl", FIN: "liiga", RUS: "khl", CZE: "khl" }[nat] ?? null;

  const id = nextPlayerId++;
  const player = {
    id,
    name: `${firstName} ${lastName}`,
    firstName,
    lastName,
    dateOfBirth: `${birthYear}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
    position,
    shoots: chance(0.62) ? "L" : "R",
    nationality: NATIONALITY_LABEL[nat],
    placeOfBirth: pick(NAMES[nat].places),
    height: Math.round(between(175, 196) + (position === "D" || position === "G" ? 3 : 0)),
    weight: Math.round(between(76, 98)),
    imageUrl: null,
    draft: null,
  };

  // internal simulation state (not emitted)
  const sim = { talent, path, juniorLeague, europeanExit, position, draft: null, currentTeamByLeague: {} };

  // NHL draft at 18 for the better prospects
  const draftYear = birthYear + 18;
  if (draftYear <= LAST_SEASON_START && talent > 0.42 && chance(clamp(talent * 1.15, 0, 0.97))) {
    const round_ = clamp(Math.ceil((1 - talent) * 9 + gauss() * 0.8), 1, 7);
    const draftTeam = pick(teamsByLeague.nhl);
    player.draft = {
      year: draftYear,
      round: round_,
      overall: (round_ - 1) * 32 + int(1, 32),
      team: { id: draftTeam.id, name: draftTeam.name },
    };
    sim.draft = player.draft;
  }

  for (let startYear = birthYear + 16; startYear <= LAST_SEASON_START; startYear++) {
    const age = startYear - birthYear;
    const leagueSlug = leagueForAge(sim, age);
    if (!leagueSlug) continue;
    const league = leagueBySlug[leagueSlug];
    const season = { slug: `${startYear}-${startYear + 1}`, startYear, endYear: startYear + 1 };
    const traded = age >= 17 && chance(0.08);
    const gpShare = between(0.6, 1);
    const stints = traded ? [gpShare * between(0.3, 0.6), null] : [gpShare];
    if (traded) stints[1] = gpShare - stints[0];

    let previousTeam = null;
    stints.forEach((share, stintIdx) => {
      let team = teamFor(sim, leagueSlug);
      if (stintIdx === 1) {
        const others = teamsByLeague[leagueSlug].filter((t) => t.id !== previousTeam.id);
        team = pick(others);
        sim.currentTeamByLeague[leagueSlug] = team;
      }
      previousTeam = team;
      const regularStats =
        position === "G" ? fixGoaliePts(goalieLine(sim, league, age, share)) : skaterLine(sim, league, age, share);
      const madePlayoffs = stintIdx === stints.length - 1 && chance(0.5);
      const postseasonStats = madePlayoffs
        ? position === "G"
          ? fixGoaliePts(goalieLine(sim, league, age, between(0.05, 0.25)))
          : skaterLine(sim, league, age, between(0.05, 0.25))
        : null;
      stats.push({
        id: `${id}-${team.id}-${season.slug}`,
        player: { id, name: player.name },
        team: { id: team.id, name: team.name },
        league: { slug: league.slug, name: league.name },
        season,
        regularStats,
        postseasonStats,
      });
    });
  }

  players.push(player);
}

// ---------------------------------------------------------------- write
mkdirSync(OUT_DIR, { recursive: true });
const leaguesOut = LEAGUES.map(({ slug, name, country, level }) => ({ slug, name, country, level }));
const write = (file, data) => writeFileSync(join(OUT_DIR, file), JSON.stringify(data, null, 1) + "\n");
write("leagues.json", leaguesOut);
write("teams.json", teams);
write("players.json", players);
write("player-stats.json", stats);
console.log(
  `mock data: ${leaguesOut.length} leagues, ${teams.length} teams, ${players.length} players, ${stats.length} stat rows -> ${OUT_DIR}`,
);
