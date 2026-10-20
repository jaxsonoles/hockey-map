"use client";

import { useState } from "react";
import type { PlayerStatsRow, StatLine } from "@/lib/types";
import { toNhle } from "@/lib/analytics/nhle";
import { fmtDec, fmtInt, fmtSvp, shortSeason } from "@/lib/format";
import { EmptyState, LeagueBadge } from "@/components/ui";

type Mode = "regular" | "playoffs";

const signed = (n: number | null) => (n === null ? "–" : n > 0 ? `+${n}` : String(n));

export function SeasonTable({ rows, goalie }: { rows: PlayerStatsRow[]; goalie: boolean }) {
  const [mode, setMode] = useState<Mode>("regular");
  const lines = rows
    .map((row) => ({ row, s: mode === "regular" ? row.regularStats : row.postseasonStats }))
    .filter((x): x is { row: PlayerStatsRow; s: StatLine } => x.s !== null && x.s.GP > 0);

  const num = "tabular px-3 py-2 text-right";
  const columns = goalie
    ? ["GP", "W", "L", "GAA", "SV%"]
    : ["GP", "G", "A", "PTS", "PPG", "PIM", "+/-", "NHLe"];

  return (
    <div className="space-y-3">
      <div role="tablist" aria-label="Season type" className="inline-flex rounded-md border border-line p-0.5 text-sm">
        {(["regular", "playoffs"] as const).map((m) => (
          <button
            key={m}
            role="tab"
            aria-selected={mode === m}
            onClick={() => setMode(m)}
            className={`rounded px-3 py-1 ${mode === m ? "bg-surface-2 text-ink" : "text-ink-muted hover:text-ink-2"}`}
          >
            {m === "regular" ? "Regular season" : "Playoffs"}
          </button>
        ))}
      </div>

      {lines.length === 0 ? (
        <EmptyState>No {mode === "regular" ? "regular-season" : "playoff"} games on record.</EmptyState>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-ink-muted">
              <tr className="border-b border-line">
                <th className="px-3 py-2 font-normal">Season</th>
                <th className="px-3 py-2 font-normal">Team</th>
                <th className="px-3 py-2 font-normal">League</th>
                {columns.map((c) => (
                  <th key={c} className="px-3 py-2 text-right font-normal">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {lines.map(({ row, s }) => (
                <tr key={row.id} className="border-b border-line last:border-0">
                  <td className="tabular px-3 py-2 text-ink-2">{shortSeason(row.season.slug)}</td>
                  <td className="px-3 py-2">{row.team.name}</td>
                  <td className="px-3 py-2">
                    <LeagueBadge slug={row.league.slug} name={row.league.name} />
                  </td>
                  <td className={num}>{s.GP}</td>
                  {goalie ? (
                    <>
                      <td className={num}>{fmtInt(s.W)}</td>
                      <td className={num}>{fmtInt(s.L)}</td>
                      <td className={num}>{fmtDec(s.GAA)}</td>
                      <td className={num}>{fmtSvp(s.SVP)}</td>
                    </>
                  ) : (
                    <>
                      <td className={num}>{s.G}</td>
                      <td className={num}>{s.A}</td>
                      <td className={`${num} font-medium`}>{s.PTS}</td>
                      <td className={num}>{fmtDec(s.PTS / s.GP)}</td>
                      <td className={num}>{s.PIM}</td>
                      <td className={num}>{signed(s.PM)}</td>
                      <td className={num}>{fmtInt(toNhle(s.PTS, s.GP, row.league.slug))}</td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
