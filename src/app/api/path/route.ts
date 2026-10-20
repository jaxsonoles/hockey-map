import { NextResponse, type NextRequest } from "next/server";
import { getDataProvider } from "@/lib/data";
import { findTeammatePath } from "@/lib/services/teammates";
import { MAX_PATH_HOPS, parseId } from "@/components/network/params";

/** GET /api/path?from=&to= : shortest teammate chain, or path: null if none within 6 hops. */
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const from = parseId(p.get("from"));
  const to = parseId(p.get("to"));
  if (from === null || to === null) {
    return NextResponse.json({ error: "from and to must be player ids" }, { status: 400 });
  }
  const provider = getDataProvider();
  const found = await provider.getPlayers([from, to]);
  if (!found.some((pl) => pl.id === from) || !found.some((pl) => pl.id === to)) {
    return NextResponse.json({ error: "Player not found" }, { status: 404 });
  }
  const path = await findTeammatePath(provider, from, to, MAX_PATH_HOPS);
  return NextResponse.json({ from, to, degrees: path ? path.length - 1 : null, path });
}
