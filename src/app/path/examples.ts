import { cacheLife } from "next/cache";
import { getDataProvider } from "@/lib/data";
import { findTeammatePath } from "@/lib/services/teammates";
import type { PlayerRef } from "@/lib/types";

export interface ExamplePair {
  from: PlayerRef;
  to: PlayerRef;
  degrees: number;
}

const MIN_DEGREES = 3;
const MAX_ATTEMPTS = 15;

/**
 * Three deterministic "try these" pairs that connect in 3+ hops: NHL players
 * paired with players from the far end of the alphabetical list, which tend to
 * sit in other leagues and eras. Bounded attempts, cached across requests.
 */
export async function getExamplePairs(): Promise<ExamplePair[]> {
  "use cache";
  cacheLife("days");

  const provider = getDataProvider();
  const [{ data: nhl }, { data: all }] = await Promise.all([
    provider.searchPlayers({ league: "nhl", limit: 10 }),
    provider.searchPlayers({ limit: 100 }),
  ]);
  const pairs: ExamplePair[] = [];
  const used = new Set<number>();
  let attempts = 0;

  for (let i = 0; i < nhl.length && pairs.length < 3; i++) {
    const from = nhl[i];
    if (used.has(from.id)) continue;
    for (let j = 0; j < 4 && attempts < MAX_ATTEMPTS; j++) {
      const to = all[all.length - 1 - ((i * 11 + j * 5) % all.length)];
      if (!to || to.id === from.id || used.has(to.id)) continue;
      attempts++;
      const path = await findTeammatePath(provider, from.id, to.id);
      if (path && path.length - 1 >= MIN_DEGREES) {
        pairs.push({ from: { id: from.id, name: from.name }, to: { id: to.id, name: to.name }, degrees: path.length - 1 });
        used.add(from.id).add(to.id);
        break;
      }
    }
  }
  return pairs;
}
