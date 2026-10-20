import Link from "next/link";
import { Suspense } from "react";
import { getDataProvider } from "@/lib/data";
import type { Position } from "@/lib/types";
import { fmtInt } from "@/lib/format";
import { EmptyState, LeagueBadge, PageHeader, PlayerLink } from "@/components/ui";
import { allPlayers, POSITIONS, summarizePlayer } from "@/components/players/queries";

const PAGE_SIZE = 25;

type Search = Record<string, string | string[] | undefined>;

export default function ExplorePage({ searchParams }: PageProps<"/players">) {
  return (
    <>
      <PageHeader title="Explore players" subtitle="Filter the player pool, then open a profile." />
      <Suspense fallback={<p className="text-sm text-ink-muted">Loading players…</p>}>
        <Explore searchParams={searchParams} />
      </Suspense>
    </>
  );
}

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;

async function Explore({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const filters = {
    q: first(sp.q)?.slice(0, 100),
    league: first(sp.league),
    position: POSITIONS.find((p) => p === first(sp.position)) as Position | undefined,
    nationality: first(sp.nationality),
    birthYear: Number(first(sp.birthYear)) || undefined,
  };
  const page = Math.max(1, Math.floor(Number(first(sp.page)) || 1));

  const provider = getDataProvider();
  const [leagues, everyone, result] = await Promise.all([
    provider.listLeagues(),
    allPlayers(provider),
    provider.searchPlayers({ ...filters, offset: (page - 1) * PAGE_SIZE, limit: PAGE_SIZE }),
  ]);
  const rows = await Promise.all(result.data.map((p) => summarizePlayer(provider, p)));
  const nationalities = [...new Set(everyone.map((p) => p.nationality))].sort();
  const birthYears = [...new Set(everyone.map((p) => Number(p.dateOfBirth.slice(0, 4))))].sort((a, b) => b - a);
  const pages = Math.max(1, Math.ceil(result.total / PAGE_SIZE));

  const pageHref = (n: number) => {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(filters)) if (v !== undefined) params.set(k, String(v));
    if (n > 1) params.set("page", String(n));
    const qs = params.toString();
    return qs ? `/players?${qs}` : "/players";
  };

  const control =
    "rounded-md border border-line bg-surface-2 px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none";

  return (
    <div className="space-y-4">
      <form method="GET" action="/players" className="flex flex-wrap items-end gap-2">
        <input
          type="search"
          name="q"
          defaultValue={filters.q}
          placeholder="Name"
          aria-label="Name"
          className={`${control} w-48 placeholder:text-ink-muted`}
        />
        <select name="league" defaultValue={filters.league ?? ""} aria-label="League" className={control}>
          <option value="">All leagues</option>
          {leagues.map((l) => (
            <option key={l.slug} value={l.slug}>
              {l.name}
            </option>
          ))}
        </select>
        <select name="position" defaultValue={filters.position ?? ""} aria-label="Position" className={control}>
          <option value="">All positions</option>
          {POSITIONS.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <select name="nationality" defaultValue={filters.nationality ?? ""} aria-label="Nationality" className={control}>
          <option value="">All nationalities</option>
          {nationalities.map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
        <select name="birthYear" defaultValue={filters.birthYear ?? ""} aria-label="Birth year" className={control}>
          <option value="">Any birth year</option>
          {birthYears.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
        <button type="submit" className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90">
          Apply
        </button>
        <Link href="/players" className="px-2 py-2 text-sm text-ink-2 hover:text-ink">
          Reset
        </Link>
      </form>

      <p className="text-sm text-ink-muted">
        {fmtInt(result.total)} player{result.total === 1 ? "" : "s"}
      </p>

      {rows.length === 0 ? (
        <EmptyState>
          No players match these filters.{" "}
          <Link href="/players" className="text-accent hover:underline">
            Clear filters
          </Link>
        </EmptyState>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-line bg-surface-1">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-ink-muted">
              <tr className="border-b border-line">
                <th className="px-3 py-2 font-normal">Player</th>
                <th className="px-3 py-2 font-normal">Pos</th>
                <th className="px-3 py-2 font-normal">Nationality</th>
                <th className="px-3 py-2 text-right font-normal">Born</th>
                <th className="px-3 py-2 font-normal">Latest team</th>
                <th className="px-3 py-2 text-right font-normal">GP</th>
                <th className="px-3 py-2 text-right font-normal">PTS</th>
                <th className="px-3 py-2 text-right font-normal">Peak NHLe</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.player.id} className="border-b border-line last:border-0 hover:bg-surface-2">
                  <td className="px-3 py-2">
                    <PlayerLink id={r.player.id} name={r.player.name} />
                  </td>
                  <td className="px-3 py-2 text-ink-2">{r.player.position}</td>
                  <td className="px-3 py-2 text-ink-2">{r.player.nationality}</td>
                  <td className="tabular px-3 py-2 text-right text-ink-2">{r.player.dateOfBirth.slice(0, 4)}</td>
                  <td className="px-3 py-2">
                    {r.latestTeam && r.latestLeague ? (
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="text-ink-2">{r.latestTeam.name}</span>
                        <LeagueBadge slug={r.latestLeague.slug} name={r.latestLeague.name} />
                      </span>
                    ) : (
                      <span className="text-ink-muted">–</span>
                    )}
                  </td>
                  <td className="tabular px-3 py-2 text-right">{fmtInt(r.GP)}</td>
                  <td className="tabular px-3 py-2 text-right">{fmtInt(r.PTS)}</td>
                  <td className="tabular px-3 py-2 text-right">
                    {r.player.position === "G" ? "–" : fmtInt(r.peakNhle)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pages > 1 && (
        <nav className="flex items-center justify-between text-sm" aria-label="Pagination">
          {page > 1 ? (
            <Link href={pageHref(page - 1)} className="text-ink-2 hover:text-ink">
              ← Previous
            </Link>
          ) : (
            <span className="text-ink-muted">← Previous</span>
          )}
          <span className="tabular text-ink-muted">
            Page {page} of {pages}
          </span>
          {page < pages ? (
            <Link href={pageHref(page + 1)} className="text-ink-2 hover:text-ink">
              Next →
            </Link>
          ) : (
            <span className="text-ink-muted">Next →</span>
          )}
        </nav>
      )}
    </div>
  );
}
