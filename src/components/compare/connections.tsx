import Link from "next/link";
import { PlayerLink } from "@/components/ui";
import { shortSeason } from "@/lib/format";
import type { PlayerComparison } from "@/lib/services/players";

const COMMON_LIMIT = 20;

/** Direct teammate links between the compared players, gaps to bridge via /path, and shared teammates. */
export function Connections({ comparison, colors }: { comparison: PlayerComparison; colors: readonly string[] }) {
  const players = comparison.profiles.map((p) => p.player);
  const color = new Map(players.map((p, i) => [p.id, colors[i]]));
  const name = new Map(players.map((p) => [p.id, p.name]));
  const linked = new Set(comparison.links.map((l) => pairKey(l.a.id, l.b.id)));
  const unlinked = players.flatMap((a, i) =>
    players.slice(i + 1).flatMap((b) => (linked.has(pairKey(a.id, b.id)) ? [] : [[a, b] as const])),
  );
  const common = comparison.commonTeammates.slice(0, COMMON_LIMIT);

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div className="space-y-3 text-sm">
        <h3 className="font-medium text-ink-2">Direct links</h3>
        {comparison.links.length === 0 && <p className="text-ink-muted">None of these players were teammates.</p>}
        <ul className="space-y-2">
          {comparison.links.map((l) => (
            <li key={pairKey(l.a.id, l.b.id)} className="text-ink-2">
              <Swatch color={color.get(l.a.id)} /> <span className="text-ink">{l.a.name}</span> and <Swatch color={color.get(l.b.id)} />{" "}
              <span className="text-ink">{l.b.name}</span> were teammates:{" "}
              {l.shared
                .map((s) => `${s.team.name} (${s.league.name}) ${shortSeason(s.season.slug)}`)
                .join("; ")}
            </li>
          ))}
        </ul>
        {unlinked.length > 0 && (
          <ul className="space-y-1.5 border-t border-line pt-3">
            {unlinked.map(([a, b]) => (
              <li key={pairKey(a.id, b.id)} className="text-ink-2">
                {a.name} and {b.name} never played together.{" "}
                <Link href={`/path?from=${a.id}&to=${b.id}`} className="text-ink hover:text-accent hover:underline">
                  Find the connection →
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="space-y-3 text-sm">
        <h3 className="font-medium text-ink-2">Common teammates</h3>
        {common.length === 0 ? (
          <p className="text-ink-muted">Nobody played with more than one of these players.</p>
        ) : (
          <ul className="space-y-1.5">
            {common.map((c) => (
              <li key={c.player.id} className="text-ink-2">
                <PlayerLink id={c.player.id} name={c.player.name} /> played with{" "}
                {c.with.map((id, i) => (
                  <span key={id}>
                    {i > 0 && (i === c.with.length - 1 ? " & " : ", ")}
                    <Swatch color={color.get(id)} /> {name.get(id)}
                  </span>
                ))}
              </li>
            ))}
          </ul>
        )}
        {comparison.commonTeammates.length > COMMON_LIMIT && (
          <p className="text-xs text-ink-muted">
            and {comparison.commonTeammates.length - COMMON_LIMIT} more
          </p>
        )}
      </div>
    </div>
  );
}

function Swatch({ color }: { color?: string }) {
  return <span className="inline-block h-2 w-2 rounded-sm align-middle" style={{ background: color }} aria-hidden />;
}

const pairKey = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);
