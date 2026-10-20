"use client";

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { SERIES_COLORS } from "@/lib/leagues";
import { fmtDec, fmtSvp } from "@/lib/format";
import { AXIS_LINE, AXIS_TICK, TooltipBox, TooltipRow } from "./chart-parts";

export interface SavePctDatum {
  season: string;
  GP: number;
  svp: number | null;
  gaa: number | null;
  leagues: string[];
}

const COLOR = SERIES_COLORS[0];

export function SavePctChart({ data }: { data: SavePctDatum[] }) {
  return (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 16, bottom: 4, left: -4 }}>
          <CartesianGrid vertical={false} stroke="var(--grid)" />
          <XAxis dataKey="season" tick={AXIS_TICK} axisLine={AXIS_LINE} tickLine={false} />
          <YAxis
            domain={["auto", "auto"]}
            tickFormatter={(v: number) => fmtSvp(v)}
            tick={AXIS_TICK}
            axisLine={false}
            tickLine={false}
            width={48}
          />
          <Tooltip
            cursor={{ stroke: "var(--axis)" }}
            content={({ active, payload }) => {
              const d = payload?.[0]?.payload as SavePctDatum | undefined;
              if (!active || !d) return null;
              return (
                <TooltipBox title={`${d.season} · ${d.leagues.join(", ")}`}>
                  <TooltipRow color={COLOR} value={fmtSvp(d.svp)} label="SV%" />
                  <TooltipRow value={fmtDec(d.gaa)} label="GAA" />
                  <TooltipRow value={d.GP} label="GP" />
                </TooltipBox>
              );
            }}
          />
          <Line
            dataKey="svp"
            stroke={COLOR}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            dot={{ r: 5, fill: COLOR, stroke: "var(--surface-1)", strokeWidth: 2 }}
            activeDot={{ r: 7, fill: COLOR, stroke: "var(--surface-1)", strokeWidth: 2 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
