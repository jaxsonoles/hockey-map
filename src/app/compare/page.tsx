import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { getDataProvider } from "@/lib/data";
import { SERIES_COLORS } from "@/lib/leagues";
import { comparePlayers } from "@/lib/services/players";
import { Card, EmptyState, PageHeader } from "@/components/ui";
import { PlayerMultiSelect } from "@/components/player-multi-select";
import { Connections } from "@/components/compare/connections";
import { NhleByAgeChart, type NhleSeries } from "@/components/compare/nhle-chart";
import { NhleTable } from "@/components/compare/nhle-table";
import { SummaryCards } from "@/components/compare/summary-cards";
import { buildTimeline, resolvePlayers } from "@/components/timeline/data";
import { parseIds } from "@/components/timeline/ids";
import { TimelineView } from "@/components/timeline/timeline-view";

const MAX_PLAYERS = 4;
/** Three mock players who were Toronto Maple Leafs teammates in 2024-25. */
const EXAMPLE_IDS = [100006, 100016, 100115];

export default function ComparePage({ searchParams }: PageProps<"/compare">) {
  return (
    <>
      <PageHeader title="Compare players" subtitle="Two to four players side by side: production, NHLe by age, and how they connect." />
      <Suspense fallback={<p className="text-sm text-ink-muted">Loading comparison…</p>}>
        <Compare searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Compare({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  await connection();
  const provider = getDataProvider();
  const players = await resolvePlayers(provider, parseIds(sp.ids), MAX_PLAYERS);
  const selected = players.map((p) => ({ id: p.id, name: p.name }));
  const picker = <PlayerMultiSelect selected={selected} max={MAX_PLAYERS} colors={SERIES_COLORS} />;

  if (!players.length) {
    const examples = await provider.getPlayers(EXAMPLE_IDS);
    return (
      <div className="space-y-4">
        {picker}
        <EmptyState>
          Pick two to four players to compare.
          {examples.length === EXAMPLE_IDS.length && (
            <span className="mt-2 block">
              Try:{" "}
              <Link href={`/compare?ids=${EXAMPLE_IDS.join(",")}`} className="text-ink hover:text-accent hover:underline">
                {examples.map((p) => p.name).join(", ")}
              </Link>
            </span>
          )}
        </EmptyState>
      </div>
    );
  }

  const [comparison, timeline] = await Promise.all([
    comparePlayers(provider, players.map((p) => p.id)),
    buildTimeline(provider, players),
  ]);
  const { profiles } = comparison;
  const now = new Date();

  if (profiles.length === 1) {
    return (
      <div className="space-y-4">
        {picker}
        <SummaryCards profiles={profiles} colors={SERIES_COLORS} now={now} />
        <EmptyState>Add another player to compare against {profiles[0].player.name}.</EmptyState>
      </div>
    );
  }

  const series: NhleSeries[] = profiles.flatMap((p, i) =>
    p.player.position === "G"
      ? []
      : [
          {
            id: p.player.id,
            name: p.player.name,
            color: SERIES_COLORS[i],
            points: p.seasons.flatMap((s) =>
              s.nhle === null
                ? []
                : [{ age: s.age, nhle: s.nhle, season: s.season.slug, league: s.leagues.map((l) => l.name).join("/") }],
            ),
          },
        ],
  );
  const goalies = profiles.filter((p) => p.player.position === "G").map((p) => p.player.name);

  return (
    <div className="space-y-6">
      {picker}
      <SummaryCards profiles={profiles} colors={SERIES_COLORS} now={now} />

      <Card title="NHLe by age (NHL-equivalent points per 82 games)">
        {series.length ? (
          <>
            <NhleByAgeChart series={series} />
            <details className="mt-3 text-sm">
              <summary className="cursor-pointer text-ink-2 hover:text-ink">Table view</summary>
              <div className="mt-2">
                <NhleTable series={series} />
              </div>
            </details>
          </>
        ) : (
          <p className="text-sm text-ink-muted">NHLe measures scoring, so it is not charted for goalies.</p>
        )}
        {series.length > 0 && goalies.length > 0 && (
          <p className="mt-3 text-xs text-ink-muted">
            {goalies.join(", ")} {goalies.length > 1 ? "are goalies" : "is a goalie"} and not charted: NHLe measures
            scoring.
          </p>
        )}
      </Card>

      <Card title="Connections">
        <Connections comparison={comparison} colors={SERIES_COLORS} />
      </Card>

      <Card title="Career timeline">
        <TimelineView data={timeline} seriesColors={SERIES_COLORS} />
      </Card>
    </div>
  );
}
