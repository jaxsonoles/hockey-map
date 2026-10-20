import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState, PageHeader } from "@/components/ui";
import { NetworkExplorer } from "@/components/network/network-explorer";
import { NetworkLegend } from "@/components/network/network-legend";
import { NetworkPicker } from "@/components/network/network-picker";
import { TeammateTable } from "@/components/network/teammate-table";
import { GRAPH_HEIGHT } from "@/components/network/graph";
import { MAX_GRAPH_NODES, networkHref, parseDepth, parseId, pathHref } from "@/components/network/params";
import { getDataProvider } from "@/lib/data";
import { positionGroup } from "@/lib/leagues";
import { buildTeammateGraph, getTeammates } from "@/lib/services/teammates";

export const metadata: Metadata = { title: "Teammate network · Hockey Map" };

export default function NetworkPage({ searchParams }: PageProps<"/network">) {
  return (
    <>
      <PageHeader
        title="Teammate network"
        subtitle="Players are linked when they were on the same team in the same season."
      />
      <Suspense
        fallback={
          <div className="animate-pulse rounded-lg border border-line bg-surface-1" style={{ height: GRAPH_HEIGHT }} />
        }
      >
        <NetworkContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function NetworkContent({ searchParams }: Pick<PageProps<"/network">, "searchParams">) {
  const sp = await searchParams;
  if (sp.player === undefined) return <StartView />;

  const id = parseId(sp.player);
  const depth = parseDepth(sp.depth);
  if (id === null) {
    return <StartView notice="That isn't a valid player id. Search for a player instead." />;
  }

  const provider = getDataProvider();
  const [graph, teammates] = await Promise.all([
    buildTeammateGraph(provider, id, { depth, maxNodes: MAX_GRAPH_NODES }),
    getTeammates(provider, id),
  ]);
  if (!graph) return <StartView notice={`No player found with id ${id}.`} />;

  const center = graph.nodes.find((n) => n.id === id)!;
  const centerShared = Object.fromEntries(teammates.map((t) => [t.player.id, t.shared]));
  const clientGraph = {
    centerId: graph.centerId,
    nodes: graph.nodes,
    links: graph.links.map(({ source, target, weight }) => ({ source, target, weight })),
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <NetworkPicker depth={depth} placeholder="Center on another player…" />
        <nav aria-label="Graph depth" className="flex rounded-md border border-line p-0.5 text-sm">
          {([1, 2] as const).map((d) => (
            <Link
              key={d}
              href={networkHref(id, d)}
              aria-current={d === depth ? "page" : undefined}
              className={`rounded px-3 py-1 ${d === depth ? "bg-surface-2 text-ink" : "text-ink-muted hover:text-ink"}`}
            >
              {d === 1 ? "Teammates" : "Teammates of teammates"}
            </Link>
          ))}
        </nav>
        <Link href={pathHref(id, null)} className="text-sm text-ink-muted hover:text-ink hover:underline">
          Find a connection from {center.name} →
        </Link>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <NetworkLegend />
        <p className="text-xs text-ink-muted">
          {graph.nodes.length} players · {graph.links.length} links
          {graph.truncated && (
            <span className="ml-2 rounded border border-line px-1.5 py-0.5 text-ink-2">
              Truncated at {MAX_GRAPH_NODES} players
            </span>
          )}
        </p>
      </div>

      <NetworkExplorer key={`${id}-${depth}`} graph={clientGraph} depth={depth} centerShared={centerShared} />

      {teammates.length ? (
        <TeammateTable centerName={center.name} teammates={teammates} depth={depth} />
      ) : (
        <EmptyState>{center.name} has no recorded teammates in the data.</EmptyState>
      )}
    </div>
  );
}

async function StartView({ notice }: { notice?: string }) {
  const { data: suggested } = await getDataProvider().searchPlayers({ league: "nhl", limit: 4 });
  return (
    <div className="space-y-6">
      {notice && <EmptyState>{notice}</EmptyState>}
      <NetworkPicker />
      <div>
        <h2 className="mb-3 text-sm font-medium text-ink-2">Or start from an NHL player</h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {suggested.map((p) => {
            const group = positionGroup(p.position);
            return (
              <li key={p.id}>
                <Link
                  href={networkHref(p.id)}
                  className="block rounded-lg border border-line bg-surface-1 p-4 hover:border-ink-muted"
                >
                  <div className="font-medium text-ink">{p.name}</div>
                  <div className="mt-1 flex items-center gap-1.5 text-xs text-ink-2">
                    <span className="h-2 w-2 rounded-full" style={{ background: group.color }} aria-hidden />
                    {group.label} · {p.nationality} · b. {p.dateOfBirth.slice(0, 4)}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
