"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { LeagueBadge, PlayerLink } from "@/components/ui";
import { shortSeason } from "@/lib/format";
import { positionGroup } from "@/lib/leagues";
import type { GraphNode, SharedStint } from "@/lib/services/teammates";
import { GRAPH_HEIGHT, type CanvasGraph } from "./graph";
import { networkHref } from "./params";

const ForceGraphCanvas = dynamic(() => import("./force-graph-canvas"), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center text-sm text-ink-muted" style={{ height: GRAPH_HEIGHT }}>
      Loading graph…
    </div>
  ),
});

const btn =
  "inline-flex items-center justify-center rounded-md border border-line px-3 py-1.5 text-sm text-ink-2 hover:bg-surface-2 hover:text-ink disabled:opacity-50";

export function NetworkExplorer({
  graph,
  depth,
  centerShared,
}: {
  graph: CanvasGraph;
  depth: 1 | 2;
  /** Shared stints between the center player and each direct teammate, keyed by teammate id. */
  centerShared: Record<number, SharedStint[]>;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const byId = useMemo(() => new Map(graph.nodes.map((n) => [n.id, n])), [graph]);
  const center = byId.get(graph.centerId)!;
  const selected = selectedId === null ? null : (byId.get(selectedId) ?? null);
  const directCount = graph.nodes.filter((n) => n.depth === 1).length;

  // For an outer-ring player: which direct teammates of the center connect them.
  const bridges = useMemo(() => {
    if (!selected || selected.depth !== 2) return [];
    const ids = graph.links
      .filter((l) => l.source === selected.id || l.target === selected.id)
      .map((l) => (l.source === selected.id ? l.target : l.source));
    return ids
      .map((id) => byId.get(id))
      .filter((n): n is GraphNode => n?.depth === 1)
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [selected, graph, byId]);

  const recenter = (id: number) => startTransition(() => router.push(networkHref(id, depth)));

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div
        className={`overflow-hidden rounded-lg border border-line bg-surface-1 transition-opacity ${pending ? "opacity-50" : ""}`}
        role="img"
        aria-label={`Teammate network for ${center.name}: ${graph.nodes.length} players and ${graph.links.length} links. The table below lists every direct teammate.`}
      >
        <ForceGraphCanvas graph={graph} selectedId={selectedId} onSelect={setSelectedId} />
      </div>

      <aside className="rounded-lg border border-line bg-surface-1 p-4 text-sm" aria-live="polite">
        {!selected ? (
          <div className="space-y-3">
            <div className="text-xs uppercase tracking-wide text-ink-muted">Center player</div>
            <NodeHeading node={center} />
            <p className="text-ink-2">
              {directCount} direct teammate{directCount === 1 ? "" : "s"}
              {depth === 2 && `, ${graph.nodes.length - directCount - 1} more two hops out`}.
            </p>
            <p className="text-ink-muted">Click a player in the graph to see what they shared with {center.name}.</p>
            <Link href={`/players/${center.id}`} className={btn}>
              Open profile
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div className="text-xs uppercase tracking-wide text-ink-muted">
                {selected.depth === 0 ? "Center player" : selected.depth === 1 ? "Direct teammate" : "Two hops away"}
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="text-xs text-ink-muted hover:text-ink"
                aria-label="Clear selection"
              >
                Clear
              </button>
            </div>
            <NodeHeading node={selected} />

            {selected.depth === 1 && (
              <div>
                <div className="mb-2 text-xs text-ink-muted">Shared with {center.name}</div>
                <ul className="space-y-2">
                  {(centerShared[selected.id] ?? []).map((s) => (
                    <li key={`${s.team.id}-${s.season.slug}`} className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="text-ink">{s.team.name}</span>
                      <LeagueBadge slug={s.league.slug} name={s.league.name} />
                      <span className="tabular text-ink-2">{shortSeason(s.season.slug)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {selected.depth === 2 && (
              <div>
                <div className="mb-2 text-xs text-ink-muted">
                  Never on {center.name}&apos;s team. Linked through:
                </div>
                <ul className="space-y-1">
                  {bridges.map((b) => (
                    <li key={b.id}>
                      <button type="button" onClick={() => setSelectedId(b.id)} className="text-ink-2 hover:text-ink hover:underline">
                        {b.name}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex flex-col gap-2">
              {selected.depth !== 0 && (
                <button type="button" className={btn} disabled={pending} onClick={() => recenter(selected.id)}>
                  {pending ? "Loading…" : "Center graph on this player"}
                </button>
              )}
              <Link href={`/players/${selected.id}`} className={btn}>
                Open profile
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}

function NodeHeading({ node }: { node: GraphNode }) {
  const group = positionGroup(node.position);
  return (
    <div>
      <PlayerLink id={node.id} name={node.name} className="text-base font-medium" />
      <div className="mt-1 flex items-center gap-1.5 text-ink-2">
        <span className="h-2.5 w-2.5 rounded-full" style={{ background: group.color }} aria-hidden />
        {group.label} ({node.position}) · {node.nationality}
      </div>
    </div>
  );
}
