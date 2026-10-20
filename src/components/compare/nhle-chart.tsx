"use client";

import { CartesianGrid, LabelList, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { fmtDec, shortSeason } from "@/lib/format";

export interface NhlePoint {
  age: number;
  nhle: number;
  league: string;
  season: string;
}

export interface NhleSeries {
  id: number;
  name: string;
  color: string;
  points: NhlePoint[];
}

const key = (id: number) => `p${id}`;

/** NHLe by age, one 2px line per compared skater, crosshair tooltip listing every player at that age. */
export function NhleByAgeChart({ series }: { series: NhleSeries[] }) {
  const ages = [...new Set(series.flatMap((s) => s.points.map((p) => p.age)))].sort((a, b) => a - b);
  const lookup = new Map(series.map((s) => [s.id, new Map(s.points.map((p) => [p.age, p]))]));
  const rows = ages.map((age) => {
    const row: Record<string, number | null> = { age };
    for (const s of series) row[key(s.id)] = lookup.get(s.id)!.get(age)?.nhle ?? null;
    return row;
  });

  // Direct end labels only where they won't collide with another series ending at the same age.
  const max = Math.max(1, ...series.flatMap((s) => s.points.map((p) => p.nhle)));
  const ends = series.map((s) => ({ id: s.id, end: s.points.at(-1) }));
  const labelled = new Set(
    ends
      .filter(
        ({ id, end }) =>
          end &&
          !ends.some((o) => o.id !== id && o.end?.age === end.age && Math.abs(o.end.nhle - end.nhle) < max * 0.08),
      )
      .map((e) => e.id),
  );

  return (
    <div>
      <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-2">
        {series.map((s) => (
          <li key={s.id} className="flex items-center gap-1.5">
            <svg width={18} height={10} aria-hidden>
              <line x1={0} x2={18} y1={5} y2={5} stroke={s.color} strokeWidth={2} />
              <circle cx={9} cy={5} r={3.5} fill={s.color} />
            </svg>
            {s.name}
          </li>
        ))}
      </ul>
      <div className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={rows} margin={{ top: 12, right: 120, bottom: 4, left: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--grid)" />
            <XAxis
              dataKey="age"
              type="number"
              domain={["dataMin", "dataMax"]}
              ticks={ages}
              allowDecimals={false}
              stroke="var(--axis)"
              tick={{ fill: "var(--ink-muted)", fontSize: 11 }}
              tickLine={false}
              label={{ value: "Age", position: "insideBottomRight", offset: -2, fill: "var(--ink-muted)", fontSize: 11 }}
              height={36}
            />
            <YAxis
              width={40}
              axisLine={false}
              tickLine={false}
              tick={{ fill: "var(--ink-muted)", fontSize: 11 }}
              allowDecimals={false}
            />
            <Tooltip
              cursor={{ stroke: "var(--axis)", strokeWidth: 1 }}
              isAnimationActive={false}
              content={({ active, label }) => {
                if (!active || label === undefined) return null;
                const age = Number(label);
                return (
                  <div className="rounded-md border border-line bg-surface-2 px-3 py-2 text-xs text-ink-2 shadow-lg">
                    <div className="mb-1 text-ink-muted">Age {age}</div>
                    {series.map((s) => {
                      const p = lookup.get(s.id)!.get(age);
                      return (
                        <div key={s.id} className="tabular flex items-center gap-2 py-0.5">
                          <span className="h-0.5 w-3 shrink-0" style={{ background: s.color }} aria-hidden />
                          <b className="w-9 text-right text-ink">{p ? fmtDec(p.nhle, 1) : "–"}</b>
                          <span>{s.name}</span>
                          {p && (
                            <span className="text-ink-muted">
                              {p.league}, {shortSeason(p.season)}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              }}
            />
            {series.map((s) => {
              const lastAge = s.points.at(-1)?.age;
              return (
                <Line
                  key={s.id}
                  dataKey={key(s.id)}
                  name={s.name}
                  stroke={s.color}
                  strokeWidth={2}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  dot={{ r: 5, fill: s.color, stroke: "var(--surface-1)", strokeWidth: 2 }}
                  activeDot={{ r: 6, fill: s.color, stroke: "var(--surface-1)", strokeWidth: 2 }}
                  connectNulls={false}
                  isAnimationActive={false}
                >
                  {labelled.has(s.id) && (
                    <LabelList
                      dataKey={key(s.id)}
                      content={({ x, y, index }) =>
                        index !== undefined && rows[index]?.age === lastAge ? (
                          <text x={Number(x) + 10} y={Number(y)} dy="0.35em" fontSize={11} fill="var(--ink-secondary)">
                            {s.name}
                          </text>
                        ) : null
                      }
                    />
                  )}
                </Line>
              );
            })}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
