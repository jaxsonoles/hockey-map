import Link from "next/link";
import { LeagueBadge, PlayerLink } from "@/components/ui";
import { shortSeason } from "@/lib/format";
import type { SharedStint, Teammate } from "@/lib/services/teammates";
import { networkHref } from "./params";

/** Stints grouped by team, oldest first: one row per team with its seasons. */
function byTeam(shared: SharedStint[]) {
  const groups = new Map<number, { stint: SharedStint; seasons: string[] }>();
  for (const s of [...shared].sort((a, b) => a.season.startYear - b.season.startYear)) {
    const g = groups.get(s.team.id) ?? { stint: s, seasons: [] };
    g.seasons.push(shortSeason(s.season.slug));
    groups.set(s.team.id, g);
  }
  return [...groups.values()];
}

/** Accessible view of the graph's first ring: every direct teammate, most shared stints first. */
export function TeammateTable({
  centerName,
  teammates,
  depth,
}: {
  centerName: string;
  teammates: Teammate[];
  depth: 1 | 2;
}) {
  return (
    <div className="overflow-x-auto rounded-lg border border-line bg-surface-1">
      <table className="w-full text-left text-sm">
        <caption className="px-4 pt-3 pb-2 text-left text-sm font-medium text-ink-2">
          {centerName}&apos;s teammates ({teammates.length}), by shared team-seasons
        </caption>
        <thead className="border-b border-line text-xs uppercase tracking-wide text-ink-muted">
          <tr>
            <th scope="col" className="px-4 py-2 font-medium">Player</th>
            <th scope="col" className="px-4 py-2 text-right font-medium">Shared seasons</th>
            <th scope="col" className="px-4 py-2 font-medium">Teams and seasons together</th>
            <th scope="col" className="px-4 py-2 font-medium"><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {teammates.map(({ player, shared }) => (
            <tr key={player.id} className="border-b border-line last:border-0 align-top">
              <td className="px-4 py-2 whitespace-nowrap">
                <PlayerLink id={player.id} name={player.name} />
              </td>
              <td className="tabular px-4 py-2 text-right text-ink-2">{shared.length}</td>
              <td className="px-4 py-2">
                <ul className="space-y-1">
                  {byTeam(shared).map(({ stint, seasons }) => (
                    <li key={stint.team.id} className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="text-ink">{stint.team.name}</span>
                      <LeagueBadge slug={stint.league.slug} name={stint.league.name} />
                      <span className="tabular text-ink-2">{seasons.join(", ")}</span>
                    </li>
                  ))}
                </ul>
              </td>
              <td className="px-4 py-2 text-right whitespace-nowrap">
                <Link href={networkHref(player.id, depth)} className="text-xs text-ink-muted hover:text-ink hover:underline">
                  Center graph
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
