export const MAX_GRAPH_NODES = 150;
export const MAX_PATH_HOPS = 6;

type Param = string | string[] | null | undefined;

const first = (v: Param) => (Array.isArray(v) ? v[0] : v ?? undefined);

/** Positive integer player id, or null when the value is missing or malformed. */
export function parseId(v: Param): number | null {
  const s = first(v);
  if (!s || !/^\d{1,9}$/.test(s)) return null;
  const n = Number(s);
  return n > 0 ? n : null;
}

/** Graph depth, capped at 2 (depth 3+ would pull in most of the database). */
export function parseDepth(v: Param): 1 | 2 {
  return first(v) === "2" ? 2 : 1;
}

export const networkHref = (id: number, depth: 1 | 2 = 1) =>
  depth === 2 ? `/network?player=${id}&depth=2` : `/network?player=${id}`;

export function pathHref(from: number | null, to: number | null) {
  const qs = new URLSearchParams();
  if (from) qs.set("from", String(from));
  if (to) qs.set("to", String(to));
  const s = qs.toString();
  return s ? `/path?${s}` : "/path";
}
