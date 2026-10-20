import { PlayerLink } from "@/components/ui";
import { fmtDec, fmtInt, fmtSvp, shortSeason } from "@/lib/format";
import { leagueTier, TIERS } from "@/lib/leagues";
import type { TimelineData } from "./data";
import { Swimlane } from "./swimlane";

/** Legend + swimlane chart + shared stints list + table view for a set of players. */
export function TimelineView({ data, seriesColors }: { data: TimelineData; seriesColors?: readonly string[] }) {
  const stints = data.rows.flatMap((r) => Object.values(r.seasons).flat());
  const present = new Set(stints.map((s) => leagueTier(s.league.slug)));
  const tiers = TIERS.filter((t) => present.has(t.id));
  const names = new Map(data.rows.map((r) => [r.player.id, r.player]));

  if (!stints.length) return <p className="text-sm text-ink-muted">No seasons on record for these players.</p>;

  return (
    <div className="space-y-4">
      <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-2">
        {tiers.map((t) => (
          <li key={t.id} className="flex items-center gap-1.5">
            <span className="h-2.5 w-4 rounded-sm" style={{ background: t.color }} aria-hidden />
            {t.label}
          </li>
        ))}
        {present.has(null) && (
          <li className="flex items-center gap-1.5">
            <span className="h-2.5 w-4 rounded-sm bg-ink-muted" aria-hidden />
            Other
          </li>
        )}
        {data.overlaps.length > 0 && (
          <li className="flex items-center gap-1.5">
            <span className="h-3 w-4 rounded-sm border-2 border-ink bg-ink-muted" aria-hidden />
            Shared team-season
          </li>
        )}
        <li className="text-ink-muted">Split bar = mid-season move</li>
      </ul>

      <Swimlane data={data} seriesColors={seriesColors} />

      {data.rows.length > 1 && (
        <div>
          <h3 className="mb-2 text-sm font-medium text-ink-2">Shared stints</h3>
          {data.overlaps.length ? (
            <ul className="space-y-1 text-sm text-ink-2">
              {data.overlaps.map((o) => (
                <li key={`${o.team.id}|${o.season}`}>
                  <span className="text-ink">{joinNames(o.playerIds.map((id) => names.get(id)?.name ?? ""))}</span>:{" "}
                  {o.team.name} ({o.league.name}), {shortSeason(o.season)}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink-muted">None of these players shared a team in the same season.</p>
          )}
        </div>
      )}

      <details className="text-sm">
        <summary className="cursor-pointer text-ink-2 hover:text-ink">Table view</summary>
        <div className="mt-2 overflow-x-auto">
          <table className="tabular w-full text-left text-xs">
            <thead className="text-ink-muted">
              <tr className="border-b border-line">
                {["Player", "Season", "Team", "League", "GP", "Stats", "NHLe", "With"].map((h) => (
                  <th key={h} className="px-2 py-1.5 font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="text-ink-2">
              {data.rows.flatMap((r) =>
                Object.entries(r.seasons).flatMap(([season, list]) =>
                  list.map((s) => (
                    <tr key={`${r.player.id}|${season}|${s.team.id}`} className="border-b border-line/50">
                      <td className="px-2 py-1">
                        <PlayerLink id={r.player.id} name={r.player.name} />
                      </td>
                      <td className="px-2 py-1">{shortSeason(season)}</td>
                      <td className="px-2 py-1 text-ink">{s.team.name}</td>
                      <td className="px-2 py-1">{s.league.name}</td>
                      <td className="px-2 py-1">{fmtInt(s.GP)}</td>
                      <td className="px-2 py-1">
                        {r.player.position === "G"
                          ? `${fmtInt(s.W)} W, ${fmtSvp(s.SVP)} SV%`
                          : `${s.G}-${s.A}-${s.PTS}`}
                      </td>
                      <td className="px-2 py-1">{fmtDec(s.nhle, 1)}</td>
                      <td className="px-2 py-1">{s.sharedWith.map((id) => names.get(id)?.name).join(", ")}</td>
                    </tr>
                  )),
                ),
              )}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

export function joinNames(names: string[]) {
  return names.length <= 2 ? names.join(" & ") : `${names.slice(0, -1).join(", ")} & ${names.at(-1)}`;
}
