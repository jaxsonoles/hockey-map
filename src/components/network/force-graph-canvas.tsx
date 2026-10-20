"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import ForceGraph2D, { type ForceGraphMethods, type LinkObject, type NodeObject } from "react-force-graph-2d";
import { positionGroup } from "@/lib/leagues";
import type { GraphNode } from "@/lib/services/teammates";
import { GRAPH_HEIGHT, type CanvasGraph } from "./graph";

type N = NodeObject<GraphNode>;
type L = LinkObject<GraphNode, { weight: number }>;

const INK = "#f0efec";
const INK_2 = "#c3c2b7";
const SURFACE = "#1a1a19";
const LINK = "rgba(195, 194, 183, 0.16)";
const LINK_OUTER = "rgba(195, 194, 183, 0.07)";
const LINK_FADED = "rgba(195, 194, 183, 0.04)";
const LINK_HI = "rgba(240, 239, 236, 0.8)";
/** Zoom level past which depth-1 names are drawn. */
const LABEL_ZOOM = 1.6;

/** Radius in graph units, with an on-screen floor so zoomed-out markers stay visible. */
const radius = (n: GraphNode, k: number) =>
  n.depth === 0 ? Math.max(9, 8 / k) : n.depth === 1 ? Math.max(5, 4.5 / k) : Math.max(3.5, 3.5 / k);
const endId = (end: L["source"]) => (typeof end === "object" ? (end as N).id : end) as number;

export default function ForceGraphCanvas({
  graph,
  selectedId,
  onSelect,
}: {
  graph: CanvasGraph;
  selectedId: number | null;
  onSelect: (id: number | null) => void;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const fgRef = useRef<ForceGraphMethods<N, L>>(undefined);
  const fitted = useRef(false);
  const [width, setWidth] = useState(0);
  const [hover, setHover] = useState<{ node: GraphNode; x: number; y: number } | null>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Spread nodes a little more than the d3 defaults so labels collide less.
  const ready = width > 0;
  useEffect(() => {
    const fg = fgRef.current;
    if (!ready || !fg) return;
    fg.d3Force("charge")?.strength(-90);
    fg.d3Force("link")?.distance(36);
    fg.d3ReheatSimulation();
  }, [ready]);

  // The force engine mutates nodes (x/y) and links (source/target -> objects), so hand it copies.
  const data = useMemo(
    () => ({ nodes: graph.nodes.map((n) => ({ ...n })), links: graph.links.map((l) => ({ ...l })) }),
    [graph],
  );
  const depthOf = useMemo(() => new Map(graph.nodes.map((n) => [n.id, n.depth])), [graph]);
  const neighbours = useMemo(() => {
    const map = new Map<number, Set<number>>();
    for (const { source, target } of graph.links) {
      map.set(source, (map.get(source) ?? new Set()).add(target));
      map.set(target, (map.get(target) ?? new Set()).add(source));
    }
    return map;
  }, [graph]);

  const hoverId = hover?.node.id ?? null;
  const isActive = (id: number) => hoverId === null || id === hoverId || !!neighbours.get(hoverId)?.has(id);
  // Links between two outer-ring players recede so the center's own ties stay readable.
  const isOuter = (l: L) => depthOf.get(endId(l.source)) === 2 && depthOf.get(endId(l.target)) === 2;
  const touchesHover = (l: L) => hoverId !== null && (endId(l.source) === hoverId || endId(l.target) === hoverId);

  const drawNode = (node: N, ctx: CanvasRenderingContext2D, k: number) => {
    const x = node.x ?? 0;
    const y = node.y ?? 0;
    const r = radius(node, k);
    const emphasized = node.id === hoverId || node.id === selectedId;

    ctx.globalAlpha = !isActive(node.id) ? 0.18 : node.depth === 2 && hoverId === null ? 0.6 : 1;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 2 * Math.PI);
    ctx.fillStyle = positionGroup(node.position).color;
    ctx.fill();
    ctx.lineWidth = 1.5 / k;
    ctx.strokeStyle = SURFACE;
    ctx.stroke();

    if (node.depth === 0 || emphasized) {
      ctx.beginPath();
      ctx.arc(x, y, r + 3 / k, 0, 2 * Math.PI);
      ctx.lineWidth = (node.depth === 0 ? 2 : 1.5) / k;
      ctx.strokeStyle = node.depth === 0 ? INK : INK_2;
      ctx.stroke();
    }

    const labelled = node.depth === 0 || emphasized || (node.depth === 1 && k >= LABEL_ZOOM);
    if (labelled && isActive(node.id)) {
      const size = 11 / k;
      ctx.font = `${node.depth === 0 ? 600 : 400} ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      const ty = y + r + 4 / k;
      ctx.lineWidth = 3 / k;
      ctx.strokeStyle = SURFACE;
      ctx.strokeText(node.name, x, ty);
      ctx.fillStyle = node.depth === 0 || emphasized ? INK : INK_2;
      ctx.fillText(node.name, x, ty);
    }
    ctx.globalAlpha = 1;
  };

  // Hit area is at least 24px across, larger than the painted dot.
  const paintHitArea = (node: N, color: string, ctx: CanvasRenderingContext2D, k: number) => {
    ctx.beginPath();
    ctx.arc(node.x ?? 0, node.y ?? 0, Math.max(radius(node, k) + 2 / k, 12 / k), 0, 2 * Math.PI);
    ctx.fillStyle = color;
    ctx.fill();
  };

  const onHover = (node: N | null) => {
    if (!node || node.x === undefined || node.y === undefined || !fgRef.current) return setHover(null);
    const p = fgRef.current.graph2ScreenCoords(node.x, node.y);
    setHover({ node, x: p.x, y: p.y });
  };

  return (
    <div ref={wrapRef} className="relative w-full overflow-hidden" style={{ height: GRAPH_HEIGHT }}>
      {width > 0 && (
        <ForceGraph2D<GraphNode, { weight: number }>
          ref={fgRef}
          graphData={data}
          width={width}
          height={GRAPH_HEIGHT}
          backgroundColor={SURFACE}
          nodeLabel={() => ""}
          nodeCanvasObject={drawNode}
          nodePointerAreaPaint={paintHitArea}
          linkColor={(l) =>
            hoverId === null ? (isOuter(l) ? LINK_OUTER : LINK) : touchesHover(l) ? LINK_HI : LINK_FADED
          }
          linkWidth={(l) => (isOuter(l) ? 0.5 : Math.min(0.6 + l.weight * 0.6, 4)) + (touchesHover(l) ? 0.5 : 0)}
          warmupTicks={100}
          cooldownTicks={150}
          onEngineStop={() => {
            if (fitted.current) return;
            fitted.current = true;
            fgRef.current?.zoomToFit(400, 48);
          }}
          onNodeHover={onHover}
          onNodeDrag={() => setHover(null)}
          onZoom={() => hover && setHover(null)}
          onNodeClick={(node) => onSelect(node.id)}
          onBackgroundClick={() => onSelect(null)}
        />
      )}
      {hover && (
        <div
          role="tooltip"
          className="pointer-events-none absolute z-10 w-max max-w-56 rounded-md border border-line bg-surface-2 px-2.5 py-1.5 text-xs shadow-lg"
          style={{
            left: Math.min(Math.max(hover.x, 90), width - 90),
            top: hover.y,
            transform: hover.y < 70 ? "translate(-50%, 16px)" : "translate(-50%, calc(-100% - 14px))",
          }}
        >
          <div className="font-medium text-ink">{hover.node.name}</div>
          <div className="mt-0.5 flex items-center gap-1.5 text-ink-2">
            <span
              className="h-0.5 w-3 rounded-full"
              style={{ background: positionGroup(hover.node.position).color }}
              aria-hidden
            />
            {positionGroup(hover.node.position).label} ({hover.node.position}) · {hover.node.nationality}
          </div>
        </div>
      )}
    </div>
  );
}
