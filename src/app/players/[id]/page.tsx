import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getDataProvider } from "@/lib/data";
import { getDevelopmentTrajectory, getPlayerProfile } from "@/lib/services/players";
import { getTeammates } from "@/lib/services/teammates";
import type { CareerSummary } from "@/lib/analytics/career";
import { fmtDec, fmtHeight, fmtInt, fmtSvp, fmtWeight, ordinal, shortSeason } from "@/lib/format";
import type { Player, PlayerStatsRow } from "@/lib/types";
import { Card, EmptyState, PageHeader, PlayerLink, StatTile } from "@/components/ui";
import { CURRENT_SEASON, goalieTotals } from "@/components/players/queries";
import { TrajectoryChart } from "@/components/players/trajectory-chart";
import { ScoringChart } from "@/components/players/scoring-chart";
import { SavePctChart } from "@/components/players/save-pct-chart";
import { SeasonTable } from "@/components/players/season-table";

/**
 * Params are resolved before streaming (no Suspense) so unknown ids get a real 404 status,
 * not a streamed soft 404. Prerendered sample ids still navigate instantly.
 */
export const instant = false;

/** A sample of ids prerendered at build time; any other id renders on first request. */
export async function generateStaticParams() {
  const { data } = await getDataProvider().searchPlayers({ limit: 25 });
  return data.map((p) => ({ id: String(p.id) }));
}

const parseId = (raw: string) => (/^\d+$/.test(raw) ? Number(raw) : null);

export async function generateMetadata({ params }: PageProps<"/players/[id]">): Promise<Metadata> {
  const id = parseId((await params).id);
  const player = id === null ? null : await getDataProvider().getPlayer(id);
  return { title: player ? `${player.name} · Hockey Map` : "Player not found · Hockey Map" };
}

export default async function PlayerPage({ params }: PageProps<"/players/[id]">) {
  const id = parseId((await params).id);
  const provider = getDataProvider();
  const profile = id === null ? null : await getPlayerProfile(provider, id);
  if (!profile) notFound();

  const { player, rows, seasons, career } = profile;
  const goalie = player.position === "G";
  const [trajectory, teammates] = await Promise.all([
    goalie ? null : getDevelopmentTrajectory(provider, player.id),
    getTeammates(provider, player.id),
  ]);

  const actions = [
    { href: `/network?player=${player.id}`, label: "Teammate network" },
    { href: `/timeline?ids=${player.id}`, label: "Career timeline" },
    { href: `/compare?ids=${player.id}`, label: "Compare" },
    { href: `/path?from=${player.id}`, label: "Find connection" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={player.name}
        subtitle={`${player.position} · Shoots ${player.shoots} · ${player.nationality}`}
        actions={
          <div className="flex flex-wrap gap-2">
            {actions.map((a) => (
              <Link
                key={a.href}
                href={a.href}
                className="rounded-md border border-line bg-surface-1 px-3 py-1.5 text-sm text-ink-2 hover:border-accent hover:text-ink"
              >
                {a.label}
              </Link>
            ))}
          </div>
        }
      />

      <Bio player={player} />

      {goalie ? <GoalieTiles rows={rows} /> : <SkaterTiles career={career} />}

      {rows.length === 0 ? (
        <EmptyState>No stats on record for this player.</EmptyState>
      ) : goalie ? (
        <Card title="Save percentage by season (regular season, GP-weighted across teams)">
          <SavePctChart data={goalieSeasons(rows)} />
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card
            title={
              trajectory && (
                <>
                  Development trajectory vs {trajectory.cohortLabel}, n={trajectory.cohortSize}{" "}
                  <span className="text-ink-muted">· NHLe by age</span>
                </>
              )
            }
          >
            {trajectory && trajectory.points.some((p) => p.nhle !== null) ? (
              <TrajectoryChart name={player.name} points={trajectory.points} cohort={trajectory.cohort} />
            ) : (
              <EmptyState>No seasons in leagues with an NHLe factor.</EmptyState>
            )}
          </Card>
          <Card title="Scoring by season (regular season)">
            <ScoringChart
              data={seasons.map((s) => ({ season: shortSeason(s.season.slug), GP: s.GP, G: s.G, A: s.A, PTS: s.PTS }))}
            />
          </Card>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[1fr_20rem]">
        <Card title="Season by season">
          <SeasonTable rows={rows} goalie={goalie} />
        </Card>
        <Card title="Most frequent teammates">
          {teammates.length === 0 ? (
            <p className="text-sm text-ink-muted">No teammates on record.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {teammates.slice(0, 8).map((t) => (
                <li key={t.player.id} className="flex items-baseline justify-between gap-3">
                  <div className="min-w-0">
                    <PlayerLink id={t.player.id} name={t.player.name} />
                    <div className="truncate text-xs text-ink-muted">
                      {t.shared[0].team.name} · {shortSeason(t.shared[0].season.slug)}
                    </div>
                  </div>
                  <span className="tabular shrink-0 text-xs text-ink-2">
                    {t.shared.length} {t.shared.length === 1 ? "season" : "seasons"}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <Link href={`/network?player=${player.id}`} className="mt-4 inline-block text-sm text-accent hover:underline">
            Open teammate network →
          </Link>
        </Card>
      </div>
    </div>
  );
}

function Bio({ player }: { player: Player }) {
  const dob = new Date(`${player.dateOfBirth}T00:00:00Z`).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
  const age = CURRENT_SEASON.startYear - Number(player.dateOfBirth.slice(0, 4));
  const d = player.draft;
  const items = [
    { label: "Born", value: `${dob} (age ${age} in ${shortSeason(CURRENT_SEASON.slug)})` },
    { label: "Birthplace", value: player.placeOfBirth },
    { label: "Height", value: fmtHeight(player.height) },
    { label: "Weight", value: fmtWeight(player.weight) },
    {
      label: "Draft",
      value: d ? `${d.year} · Round ${d.round}, ${ordinal(d.overall)} overall · ${d.team.name}` : "Undrafted",
    },
  ];
  return (
    <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2 lg:grid-cols-5">
      {items.map((item) => (
        <div key={item.label}>
          <dt className="text-xs text-ink-muted">{item.label}</dt>
          <dd className="text-ink-2">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function SkaterTiles({ career }: { career: CareerSummary }) {
  const peak = career.peak;
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
      <StatTile label="Career GP" value={fmtInt(career.GP)} hint={`${career.seasons} seasons`} />
      <StatTile label="Career PTS" value={fmtInt(career.PTS)} hint={`${fmtInt(career.G)} G · ${fmtInt(career.A)} A`} />
      <StatTile label="Career PPG" value={fmtDec(career.ppg)} />
      <StatTile
        label="Peak NHLe"
        value={fmtInt(peak?.nhle)}
        hint={peak ? `${shortSeason(peak.season.slug)} · ${peak.leagues.map((l) => l.name).join(", ")}` : "Min 10 GP"}
      />
      <StatTile label="Latest NHLe" value={fmtInt(career.latestNhle)} hint="NHL points per 82 games" />
    </div>
  );
}

function GoalieTiles({ rows }: { rows: PlayerStatsRow[] }) {
  const totals = goalieTotals(rows);
  const best = goalieSeasons(rows)
    .filter((s) => s.GP >= 10 && s.svp !== null)
    .reduce<ReturnType<typeof goalieSeasons>[number] | null>((b, s) => (!b || s.svp! > b.svp! ? s : b), null);
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
      <StatTile label="Career GP" value={fmtInt(totals.GP)} />
      <StatTile label="Career W" value={fmtInt(totals.W)} />
      <StatTile label="Career SV%" value={fmtSvp(totals.svp)} hint="GP-weighted" />
      <StatTile label="Career GAA" value={fmtDec(totals.gaa)} hint="GP-weighted" />
      <StatTile
        label="Best SV%"
        value={fmtSvp(best?.svp)}
        hint={best ? `${best.season} · ${best.leagues.join(", ")}` : "Min 10 GP"}
      />
    </div>
  );
}

/** One point per season, merging mid-season moves (rows arrive oldest first). */
function goalieSeasons(rows: PlayerStatsRow[]) {
  const bySeason = new Map<string, PlayerStatsRow[]>();
  for (const row of rows) bySeason.set(row.season.slug, [...(bySeason.get(row.season.slug) ?? []), row]);
  return [...bySeason.entries()].map(([slug, seasonRows]) => {
    const t = goalieTotals(seasonRows);
    return {
      season: shortSeason(slug),
      GP: t.GP,
      svp: t.svp,
      gaa: t.gaa,
      leagues: [...new Set(seasonRows.map((r) => r.league.name))],
    };
  });
}
