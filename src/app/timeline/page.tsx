import Link from "next/link";
import { Suspense } from "react";
import { getDataProvider } from "@/lib/data";
import { getTeammates } from "@/lib/services/teammates";
import { Card, EmptyState, PageHeader } from "@/components/ui";
import { PlayerMultiSelect } from "@/components/player-multi-select";
import { AddTeammatesButton } from "@/components/timeline/add-teammates-button";
import { buildTimeline, resolvePlayers } from "@/components/timeline/data";
import { parseIds } from "@/components/timeline/ids";
import { TimelineView } from "@/components/timeline/timeline-view";

const MAX_PLAYERS = 8;
/** Three mock players who were Toronto Marlies teammates in 2021-22. */
const EXAMPLE_IDS = [100006, 100044, 100060];

export default function TimelinePage({ searchParams }: PageProps<"/timeline">) {
  return (
    <>
      <PageHeader
        title="Career timeline"
        subtitle="Line up careers season by season. Outlined bars mark seasons where selected players shared a team."
      />
      <Suspense fallback={<p className="text-sm text-ink-muted">Loading timeline…</p>}>
        <Timeline searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Timeline({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const provider = getDataProvider();
  const players = await resolvePlayers(provider, parseIds(sp.ids), MAX_PLAYERS);
  const selected = players.map((p) => ({ id: p.id, name: p.name }));

  if (!players.length) {
    const examples = await provider.getPlayers(EXAMPLE_IDS);
    return (
      <div className="space-y-4">
        <PlayerMultiSelect selected={[]} max={MAX_PLAYERS} />
        <EmptyState>
          Pick up to {MAX_PLAYERS} players to compare their careers on one timeline.
          {examples.length === EXAMPLE_IDS.length && (
            <span className="mt-2 block">
              Try:{" "}
              <Link href={`/timeline?ids=${EXAMPLE_IDS.join(",")}`} className="text-ink hover:text-accent hover:underline">
                {examples.map((p) => p.name).join(", ")}
              </Link>
            </span>
          )}
        </EmptyState>
      </div>
    );
  }

  const [data, mates] = await Promise.all([buildTimeline(provider, players), getTeammates(provider, players[0].id)]);
  const ids = players.map((p) => p.id);
  const top = mates
    .filter((m) => !ids.includes(m.player.id))
    .slice(0, 5)
    .map((m) => m.player);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PlayerMultiSelect selected={selected} max={MAX_PLAYERS} />
        <AddTeammatesButton ids={ids} teammates={top} playerName={players[0].name} max={MAX_PLAYERS} />
      </div>
      <Card>
        <TimelineView data={data} />
      </Card>
    </div>
  );
}
