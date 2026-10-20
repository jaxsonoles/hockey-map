# Hockey Map

Map hockey players together by **teams and timelines**, with development analytics for players.
v1 runs entirely on **mock data shaped like the Elite Prospects API**, so the real API can be swapped in later without touching UI code.

## Features (v1)

| Route | What it does |
|---|---|
| `/` | Search, feature tour, top prospects ranked by NHLe |
| `/players` | Explore and filter players (league, position, nationality, birth year) |
| `/players/[id]` | Profile: bio, stats by season, scoring chart, development trajectory vs birth-year peers, frequent teammates |
| `/network?player=` | Interactive teammate graph (1–2 hops) |
| `/path?from=&to=` | "Degrees of separation": the shortest teammate chain between two players |
| `/timeline?ids=` | Career swimlanes for up to 8 players, with shared team-seasons highlighted |
| `/compare?ids=` | Compare 2–4 players: career summary, NHLe-by-age overlay, direct and common teammates |

## Getting started

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # vitest: analytics + teammate graph / path finding
npm run typecheck
npm run mock:gen   # regenerate mock data (deterministic seed)
```

## Architecture

```
 UI (app/ routes, server components + client charts)
        │
        ▼
 services/            players.ts (profile, trajectory, compare)
                      teammates.ts (teammates, graph, shortest path)
        │      ▲
        │      └── analytics/   pure functions: nhle, seasons, career, trajectory
        ▼
 DataProvider  ◄── the only data seam (src/lib/data/provider.ts)
   ├─ MockProvider            reads src/lib/data/mock/*.json   (v1)
   └─ EliteProspectsProvider  server-only, API key from env    (next)
```

- **Types** (`src/lib/types.ts`) mirror Elite Prospects v1 resources (`Player`, `PlayerStatsRow` with `regularStats` / `postseasonStats`, `Team`, `League`, `Season` slugs like `2023-2024`).
- **Teammate model:** two players are linked when they share a `team.id` and `season.slug`. Everything (graph, paths, timeline overlaps, common teammates) is derived from `getPlayerStats` + `getTeamSeasonStats`, two calls the real API supports.
- **Analytics** are pure and unit-tested. NHLe translation factors in `analytics/nhle.ts` are **mock values** and should be fitted on real data later.
- **Colors** (`src/lib/leagues.ts`): leagues fold into 6 tiers with a CVD-validated palette; network nodes use 3 position-group colors; compared players use 4 series colors.

## Switching to the Elite Prospects API

1. Add `ELITEPROSPECTS_API_KEY` to `.env.local` (server-only; never expose it with a `NEXT_PUBLIC_` prefix).
2. Implement `EliteProspectsProvider` against `DataProvider`, mapping EP responses into `src/lib/types.ts`.
3. Select it in `getDataProvider()` (`src/lib/data/index.ts`) via `DATA_SOURCE=eliteprospects`.
4. Add caching (Next `"use cache"` + `cacheLife`) around roster lookups: graph and path queries fan out to many `getTeamSeasonStats` calls, and rate limits will matter.
5. `getStatsByBirthYear` (peer cohorts) may need a precomputed or cached index rather than a live query.

The mock data is synthetic: player names, careers and stats are generated. Team and league names are real, for realism.
