import { NextResponse, type NextRequest } from "next/server";
import { getDataProvider } from "@/lib/data";
import type { Position } from "@/lib/types";

const POSITIONS = new Set<Position>(["C", "LW", "RW", "D", "G"]);

/** GET /api/players?q=&league=&teamId=&position=&nationality=&birthYear=&offset=&limit= */
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const num = (key: string) => {
    const v = p.get(key);
    const n = v === null ? NaN : Number(v);
    return Number.isFinite(n) ? n : undefined;
  };
  const position = p.get("position");
  const result = await getDataProvider().searchPlayers({
    q: p.get("q")?.slice(0, 100) || undefined,
    league: p.get("league") || undefined,
    teamId: num("teamId"),
    position: position && POSITIONS.has(position as Position) ? (position as Position) : undefined,
    nationality: p.get("nationality") || undefined,
    birthYear: num("birthYear"),
    offset: num("offset"),
    limit: num("limit"),
  });
  return NextResponse.json(result);
}
