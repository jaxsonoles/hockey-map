import { NextResponse, type NextRequest } from "next/server";
import { getDataProvider } from "@/lib/data";
import { buildTeammateGraph } from "@/lib/services/teammates";
import { MAX_GRAPH_NODES, parseDepth, parseId } from "@/components/network/params";

/** GET /api/players/{id}/graph?depth=1|2&maxNodes= */
export async function GET(req: NextRequest, ctx: RouteContext<"/api/players/[id]/graph">) {
  const id = parseId((await ctx.params).id);
  if (id === null) return NextResponse.json({ error: "Invalid player id" }, { status: 400 });

  const p = req.nextUrl.searchParams;
  const requested = Number(p.get("maxNodes"));
  const maxNodes = Number.isInteger(requested) && requested > 0 ? Math.min(requested, MAX_GRAPH_NODES) : MAX_GRAPH_NODES;

  const graph = await buildTeammateGraph(getDataProvider(), id, { depth: parseDepth(p.get("depth")), maxNodes });
  if (!graph) return NextResponse.json({ error: "Player not found" }, { status: 404 });
  return NextResponse.json(graph);
}
