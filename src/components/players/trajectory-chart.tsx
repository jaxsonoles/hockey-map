"use client";

import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { SERIES_COLORS } from "@/lib/leagues";
import { fmtInt, ordinal, shortSeason } from "@/lib/format";
import type { CohortPoint } from "@/lib/analytics/trajectory";
import type { TrajectoryPoint } from "@/lib/services/players";
import { AXIS_LINE, AXIS_TICK, Legend, TooltipBox, TooltipRow } from "./chart-parts";

const PLAYER = SERIES_COLORS[0];
const NEUTRAL = "#898781";

interface Datum {
  age: number;
  band: [number, number] | null;
  median: number | null;
  count: number;
  nhle: number | null;
  point: TrajectoryPoint | null;
}

export function TrajectoryChart({
  name,
  points,
  cohort,
}: {
  name: string;
  points: TrajectoryPoint[];
  cohort: CohortPoint[];
}) {
  const ages = [...new Set([...points.map((p) => p.age), ...cohort.map((c) => c.age)])].sort((a, b) => a - b);
  const data: Datum[] = ages.map((age) => {
    const c = cohort.find((x) => x.age === age);
    const p = points.find((x) => x.age === age) ?? null;
    return {
      age,
      band: c ? [c.p25, c.p75] : null,
      median: c?.median ?? null,
      count: c?.count ?? 0,
      nhle: p?.nhle ?? null,
      point: p,
    };
  });

  return (
    <div>
      <Legend
        items={[
          { label: name, color: PLAYER, key: "line" },
          { label: "Cohort median", color: NEUTRAL, key: "dashed" },
          { label: "Cohort middle 50% (p25–p75)", color: NEUTRAL, key: "band" },
        ]}
      />
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 8, right: 16, bottom: 4, left: -8 }}>
            <CartesianGrid vertical={false} stroke="var(--grid)" />
            <XAxis
              dataKey="age"
              type="number"
              domain={["dataMin", "dataMax"]}
              allowDecimals={false}
              tick={AXIS_TICK}
              axisLine={AXIS_LINE}
              tickLine={false}
              label={{ value: "Age", position: "insideBottomRight", offset: -2, fill: "var(--ink-muted)", fontSize: 12 }}
            />
            <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} width={48} />
            <Tooltip
              cursor={{ stroke: "var(--axis)" }}
              content={({ active, payload }) => {
                const d = payload?.[0]?.payload as Datum | undefined;
                if (!active || !d) return null;
                return (
                  <TooltipBox
                    title={
                      d.point
                        ? `Age ${d.age} · ${shortSeason(d.point.season)} · ${d.point.leagues.join(", ")}`
                        : `Age ${d.age}`
                    }
                  >
                    {d.point && <TooltipRow color={PLAYER} value={fmtInt(d.point.nhle)} label="NHLe" />}
                    {d.point?.cohortPercentile != null && (
                      <TooltipRow value={ordinal(Math.round(d.point.cohortPercentile))} label="cohort percentile" />
                    )}
                    {d.median !== null && <TooltipRow color={NEUTRAL} value={fmtInt(d.median)} label="cohort median" />}
                    {d.band && (
                      <TooltipRow
                        value={`${fmtInt(d.band[0])}–${fmtInt(d.band[1])}`}
                        label={`middle 50%, n=${d.count}`}
                      />
                    )}
                  </TooltipBox>
                );
              }}
            />
            <Area dataKey="band" stroke="none" fill={NEUTRAL} fillOpacity={0.18} isAnimationActive={false} />
            <Line
              dataKey="median"
              stroke={NEUTRAL}
              strokeWidth={2}
              strokeDasharray="5 4"
              dot={false}
              activeDot={false}
              isAnimationActive={false}
            />
            <Line
              dataKey="nhle"
              stroke={PLAYER}
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              dot={{ r: 5, fill: PLAYER, stroke: "var(--surface-1)", strokeWidth: 2 }}
              activeDot={{ r: 7, fill: PLAYER, stroke: "var(--surface-1)", strokeWidth: 2 }}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
