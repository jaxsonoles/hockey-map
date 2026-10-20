"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { SERIES_COLORS } from "@/lib/leagues";
import { fmtDec, fmtInt } from "@/lib/format";
import { AXIS_LINE, AXIS_TICK, Legend, TooltipBox, TooltipRow } from "./chart-parts";

export interface ScoringDatum {
  season: string;
  GP: number;
  G: number;
  A: number;
  PTS: number;
}

const GOALS = SERIES_COLORS[0];
const ASSISTS = SERIES_COLORS[1];
/** Stroke in the card surface color draws the 2px gap between stacked segments. */
const GAP = { stroke: "var(--surface-1)", strokeWidth: 2 };

export function ScoringChart({ data }: { data: ScoringDatum[] }) {
  return (
    <div>
      <Legend
        items={[
          { label: "Goals", color: GOALS, key: "rect" },
          { label: "Assists", color: ASSISTS, key: "rect" },
        ]}
      />
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, bottom: 4, left: -8 }}>
            <CartesianGrid vertical={false} stroke="var(--grid)" />
            <XAxis dataKey="season" tick={AXIS_TICK} axisLine={AXIS_LINE} tickLine={false} />
            <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} allowDecimals={false} width={40} />
            <Tooltip
              cursor={{ fill: "rgba(255,255,255,0.04)" }}
              content={({ active, payload }) => {
                const d = payload?.[0]?.payload as ScoringDatum | undefined;
                if (!active || !d) return null;
                return (
                  <TooltipBox title={`${d.season} · ${d.GP} GP`}>
                    <TooltipRow color={GOALS} value={fmtInt(d.G)} label="goals" />
                    <TooltipRow color={ASSISTS} value={fmtInt(d.A)} label="assists" />
                    <TooltipRow value={`${fmtInt(d.PTS)} (${fmtDec(d.GP ? d.PTS / d.GP : null)}/gm)`} label="points" />
                  </TooltipBox>
                );
              }}
            />
            <Bar dataKey="G" name="Goals" stackId="pts" fill={GOALS} maxBarSize={24} {...GAP} isAnimationActive={false} />
            <Bar
              dataKey="A"
              name="Assists"
              stackId="pts"
              fill={ASSISTS}
              maxBarSize={24}
              radius={[4, 4, 0, 0]}
              {...GAP}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
