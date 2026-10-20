/** Upper bound on raw ids read from the URL, before unknown ids are dropped and the page cap applies. */
export const RAW_ID_LIMIT = 32;

/** Parses `?ids=1,2,3` defensively: numeric only, deduped, bounded. Unknown ids are dropped by resolvePlayers. */
export function parseIds(raw: string | string[] | undefined, limit = RAW_ID_LIMIT): number[] {
  const joined = Array.isArray(raw) ? raw.join(",") : (raw ?? "");
  const ids: number[] = [];
  for (const part of joined.split(",")) {
    const s = part.trim();
    if (!/^\d{1,9}$/.test(s)) continue;
    const id = Number(s);
    if (!ids.includes(id)) ids.push(id);
    if (ids.length >= limit) break;
  }
  return ids;
}
