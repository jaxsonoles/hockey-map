import { fmtDec, shortSeason } from "@/lib/format";
import type { NhleSeries } from "./nhle-chart";

/** Table twin of the NHLe-by-age chart: ages down, players across. */
export function NhleTable({ series }: { series: NhleSeries[] }) {
  const ages = [...new Set(series.flatMap((s) => s.points.map((p) => p.age)))].sort((a, b) => a - b);
  const lookup = new Map(series.map((s) => [s.id, new Map(s.points.map((p) => [p.age, p]))]));

  return (
    <div className="overflow-x-auto">
      <table className="tabular w-full text-left text-xs">
        <thead className="text-ink-muted">
          <tr className="border-b border-line">
            <th className="px-2 py-1.5 font-medium">Age</th>
            {series.map((s) => (
              <th key={s.id} className="px-2 py-1.5 font-medium">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-sm" style={{ background: s.color }} aria-hidden />
                  {s.name}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="text-ink-2">
          {ages.map((age) => (
            <tr key={age} className="border-b border-line/50">
              <td className="px-2 py-1 text-ink-muted">{age}</td>
              {series.map((s) => {
                const p = lookup.get(s.id)!.get(age);
                return (
                  <td key={s.id} className="px-2 py-1">
                    {p ? (
                      <>
                        <span className="text-ink">{fmtDec(p.nhle, 1)}</span>{" "}
                        <span className="text-ink-muted">
                          {p.league}, {shortSeason(p.season)}
                        </span>
                      </>
                    ) : (
                      "–"
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
