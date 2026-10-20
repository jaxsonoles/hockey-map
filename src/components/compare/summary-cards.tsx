import type { ReactNode } from "react";
import { PlayerLink } from "@/components/ui";
import { fmtDec, fmtInt, fmtSvp, shortSeason } from "@/lib/format";
import type { PlayerProfile } from "@/lib/services/players";

const COLS = ["", "lg:grid-cols-1", "lg:grid-cols-2", "lg:grid-cols-3", "lg:grid-cols-4"];

/** Side-by-side career cards; the series swatch beside each name is the player's identity across the page. */
export function SummaryCards({ profiles, colors, now }: { profiles: PlayerProfile[]; colors: readonly string[]; now: Date }) {
  return (
    <div className={`grid grid-cols-1 gap-4 sm:grid-cols-2 ${COLS[profiles.length] ?? COLS[4]}`}>
      {profiles.map((profile, i) => (
        <SummaryCard key={profile.player.id} profile={profile} color={colors[i]} now={now} />
      ))}
    </div>
  );
}

function SummaryCard({ profile, color, now }: { profile: PlayerProfile; color: string; now: Date }) {
  const { player, career, rows } = profile;
  const goalie = player.position === "G";
  const draft = player.draft
    ? `${player.draft.year} R${player.draft.round} #${player.draft.overall}, ${player.draft.team.name}`
    : "Undrafted";

  let stats: [string, ReactNode][];
  if (goalie) {
    const W = rows.reduce((n, r) => n + (r.regularStats.W ?? 0), 0);
    stats = [
      ["GP", fmtInt(career.GP)],
      ["W", fmtInt(W)],
      ["GAA", fmtDec(weighted(rows, "GAA"))],
      ["SV%", fmtSvp(weighted(rows, "SVP"))],
    ];
  } else {
    const peak = career.peak;
    stats = [
      ["GP", fmtInt(career.GP)],
      ["G", fmtInt(career.G)],
      ["A", fmtInt(career.A)],
      ["PTS", fmtInt(career.PTS)],
      ["PPG", fmtDec(career.ppg)],
      [
        "Peak NHLe",
        peak ? (
          <>
            {fmtDec(peak.nhle, 1)}
            <span className="block text-xs font-normal text-ink-muted">
              {shortSeason(peak.season.slug)}, {peak.leagues.map((l) => l.name).join("/")}
            </span>
          </>
        ) : (
          "–"
        ),
      ],
      ["Latest NHLe", fmtDec(career.latestNhle, 1)],
    ];
  }

  return (
    <section className="rounded-lg border border-line bg-surface-1 p-4">
      <div className="flex items-center gap-2">
        <span className="h-3 w-3 shrink-0 rounded-sm" style={{ background: color }} aria-hidden />
        <PlayerLink id={player.id} name={player.name} className="text-lg font-semibold" />
      </div>
      <p className="mt-1 text-xs text-ink-2">
        {player.position} · Age {age(player.dateOfBirth, now)} · {player.nationality}
      </p>
      <p className="mt-0.5 text-xs text-ink-muted">{draft}</p>
      <dl className="mt-3 grid grid-cols-3 gap-x-3 gap-y-2">
        {stats.map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs text-ink-muted">{label}</dt>
            <dd className="font-semibold text-ink">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** GP-weighted average of a goalie rate stat across stat rows. */
function weighted(rows: PlayerProfile["rows"], stat: "GAA" | "SVP"): number | null {
  let sum = 0;
  let gp = 0;
  for (const { regularStats: s } of rows) {
    const v = s[stat];
    if (v === undefined || s.GP <= 0) continue;
    sum += v * s.GP;
    gp += s.GP;
  }
  return gp > 0 ? sum / gp : null;
}

function age(dateOfBirth: string, now: Date) {
  const [y, m, d] = dateOfBirth.split("-").map(Number);
  const had = now.getMonth() + 1 > m || (now.getMonth() + 1 === m && now.getDate() >= d);
  return now.getFullYear() - y - (had ? 0 : 1);
}
