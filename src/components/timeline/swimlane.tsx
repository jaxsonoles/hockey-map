"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { PlayerLink } from "@/components/ui";
import { fmtDec, fmtInt, fmtSvp, shortSeason } from "@/lib/format";
import { leagueColor, tierLabel } from "@/lib/leagues";
import type { TimelineData, TimelineStint } from "./data";

/** Season columns stretch to fill the lane area, and scroll horizontally below this width. */
const MIN_COL_W = 60;
const MAX_COL_W = 120;
const ROW_H = 40;
const BAR_H = 24;
const GAP = 2;
const AXIS_H = 28;
const SPLIT_H = (BAR_H - GAP) / 2;
const INK = "#f0efec";
const DARK = "#0d0d0d";

interface Hover {
  row: number;
  season: string;
  k: number;
  x: number;
  y: number;
  below: boolean;
}

/** Career swimlanes: one lane per player, one column per season, bars colored by league tier. */
export function Swimlane({ data, seriesColors }: { data: TimelineData; seriesColors?: readonly string[] }) {
  const [hover, setHover] = useState<Hover | null>(null);
  const [laneWidth, setLaneWidth] = useState(0);
  const laneRef = useRef<HTMLDivElement>(null);
  const { seasons, rows, overlaps } = data;
  const COL_W = Math.min(MAX_COL_W, Math.max(MIN_COL_W, Math.floor(laneWidth / Math.max(1, seasons.length)) || 76));

  useEffect(() => {
    const el = laneRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setLaneWidth(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const col = new Map(seasons.map((s, i) => [s, i]));
  const width = seasons.length * COL_W;
  const height = AXIS_H + rows.length * ROW_H;
  const rowIndex = new Map(rows.map((r, i) => [r.player.id, i]));

  useEffect(() => {
    if (!hover) return;
    const clear = () => setHover(null);
    window.addEventListener("scroll", clear, { passive: true });
    return () => window.removeEventListener("scroll", clear);
  }, [hover]);

  const barY = (row: number, k: number, n: number) => {
    const top = AXIS_H + row * ROW_H + (ROW_H - BAR_H) / 2;
    return n > 1 ? { y: top + k * (SPLIT_H + GAP), h: SPLIT_H } : { y: top, h: BAR_H };
  };

  const show = (row: number, season: string, k: number, el: Element) => {
    const r = el.getBoundingClientRect();
    const below = r.top < 160;
    const x = Math.min(Math.max(r.left + r.width / 2, 136), window.innerWidth - 136);
    setHover({ row, season, k, x, y: below ? r.bottom + 6 : r.top - 6, below });
  };

  // Team-name labels ride runs of consecutive single-team seasons, only when the name fits.
  const labels = rows.flatMap((row, ri) => {
    const runs: { start: number; end: number; stint: TimelineStint }[] = [];
    seasons.forEach((s, ci) => {
      const stints = row.seasons[s];
      const last = runs.at(-1);
      if (stints?.length !== 1) return;
      if (last && last.end === ci - 1 && last.stint.team.id === stints[0].team.id && row.seasons[seasons[ci - 1]]?.length === 1) {
        last.end = ci;
      } else runs.push({ start: ci, end: ci, stint: stints[0] });
    });
    return runs
      .filter((run) => run.stint.team.name.length * 6.4 + 12 <= (run.end - run.start + 1) * COL_W - GAP)
      .map((run) => ({ ...run, row: ri }));
  });

  const overlapsByCol = new Map<number, number>();
  const connectors = overlaps.flatMap((o) => {
    const ci = col.get(o.season);
    if (ci === undefined) return [];
    const slot = overlapsByCol.get(ci) ?? 0;
    overlapsByCol.set(ci, slot + 1);
    const ends = o.playerIds
      .map((id) => {
        const ri = rowIndex.get(id)!;
        const stints = rows[ri].seasons[o.season] ?? [];
        const k = stints.findIndex((st) => st.team.id === o.team.id);
        return { ri, ...barY(ri, k, stints.length) };
      })
      .sort((a, b) => a.ri - b.ri);
    const x = ci * COL_W + COL_W / 2 + (slot % 2 ? 1 : -1) * Math.ceil(slot / 2) * 8;
    return ends.slice(1).map((end, i) => ({
      key: `${o.team.id}|${o.season}|${i}`,
      x,
      y1: ends[i].y + ends[i].h,
      y2: end.y,
    }));
  });

  const hovered = hover ? rows[hover.row].seasons[hover.season]?.[hover.k] : undefined;

  return (
    <div className="relative flex">
      <div className="w-32 shrink-0 sm:w-44" style={{ paddingTop: AXIS_H }}>
        {rows.map((r, i) => (
          <div key={r.player.id} className="flex items-center gap-2 pr-3 text-sm" style={{ height: ROW_H }}>
            {seriesColors?.[i] && (
              <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: seriesColors[i] }} aria-hidden />
            )}
            <PlayerLink id={r.player.id} name={r.player.name} className="truncate" />
            <span className="shrink-0 text-xs text-ink-muted">{r.player.position}</span>
          </div>
        ))}
      </div>
      <div ref={laneRef} className="min-w-0 flex-1 overflow-x-auto" onScroll={() => setHover(null)}>
        <svg width={width} height={height} role="group" aria-label="Career timeline by season" className="block">
          {seasons.map((s, ci) => (
            <g key={s}>
              <line x1={ci * COL_W} x2={ci * COL_W} y1={AXIS_H} y2={height} stroke="var(--grid)" />
              <text
                x={ci * COL_W + COL_W / 2}
                y={AXIS_H - 10}
                textAnchor="middle"
                fontSize={11}
                fill="var(--ink-muted)"
                className="tabular"
              >
                {shortSeason(s)}
              </text>
            </g>
          ))}
          <line x1={0} x2={width} y1={AXIS_H} y2={AXIS_H} stroke="var(--axis)" />
          {rows.map((_, ri) => (
            <line
              key={ri}
              x1={0}
              x2={width}
              y1={AXIS_H + (ri + 1) * ROW_H}
              y2={AXIS_H + (ri + 1) * ROW_H}
              stroke="var(--grid)"
            />
          ))}

          {rows.map((row, ri) =>
            Object.entries(row.seasons).flatMap(([season, stints]) => {
              const ci = col.get(season)!;
              return stints.map((st, k) => {
                const { y, h } = barY(ri, k, stints.length);
                const x = ci * COL_W + GAP / 2;
                const w = COL_W - GAP;
                const active = hover?.row === ri && hover.season === season && hover.k === k;
                return (
                  <g key={`${season}|${st.team.id}|${k}`}>
                    <rect
                      x={x}
                      y={y}
                      width={w}
                      height={h}
                      rx={4}
                      fill={leagueColor(st.league.slug)}
                      style={active ? { filter: "brightness(1.25)" } : undefined}
                    />
                    {st.sharedWith.length > 0 && (
                      <rect
                        x={x + 1}
                        y={y + 1}
                        width={w - 2}
                        height={h - 2}
                        rx={3}
                        fill="none"
                        stroke={INK}
                        strokeWidth={2}
                      />
                    )}
                  </g>
                );
              });
            }),
          )}

          {connectors.map((c) => (
            <line key={c.key} x1={c.x} x2={c.x} y1={c.y1} y2={c.y2} stroke={INK} strokeWidth={1.5} pointerEvents="none" />
          ))}

          {labels.map((l) => {
            const { y, h } = barY(l.row, 0, 1);
            const fill = leagueColor(l.stint.league.slug);
            return (
              <text
                key={`${l.row}|${l.start}`}
                x={((l.start + l.end + 1) / 2) * COL_W}
                y={y + h / 2}
                dy="0.35em"
                textAnchor="middle"
                fontSize={11}
                fontWeight={500}
                fill={labelInk(fill)}
                stroke={fill}
                strokeWidth={4}
                strokeLinejoin="round"
                paintOrder="stroke"
                pointerEvents="none"
              >
                {l.stint.team.name}
              </text>
            );
          })}

          {rows.map((row, ri) =>
            Object.entries(row.seasons).flatMap(([season, stints]) => {
              const ci = col.get(season)!;
              return stints.map((st, k) => {
                const laneTop = AXIS_H + ri * ROW_H;
                const h = ROW_H / stints.length;
                return (
                  <rect
                    key={`hit|${season}|${st.team.id}|${k}`}
                    x={ci * COL_W}
                    y={laneTop + k * h}
                    width={COL_W}
                    height={h}
                    fill="transparent"
                    tabIndex={0}
                    aria-label={`${row.player.name}, ${st.team.name}, ${st.league.name}, ${shortSeason(season)}`}
                    className="cursor-default outline-none focus-visible:stroke-[var(--ink-primary)]"
                    onPointerEnter={(e) => show(ri, season, k, e.currentTarget)}
                    onPointerLeave={() => setHover(null)}
                    onFocus={(e) => show(ri, season, k, e.currentTarget)}
                    onBlur={() => setHover(null)}
                  />
                );
              });
            }),
          )}
        </svg>
      </div>

      {hover && hovered && (
        <StintTooltip
          stint={hovered}
          player={rows[hover.row].player}
          names={new Map(rows.map((r) => [r.player.id, r.player.name]))}
          style={{
            left: hover.x,
            top: hover.y,
            transform: `translate(-50%, ${hover.below ? "0" : "-100%"})`,
          }}
        />
      )}
    </div>
  );
}

function StintTooltip({
  stint,
  player,
  names,
  style,
}: {
  stint: TimelineStint;
  player: { name: string; position: string };
  names: Map<number, string>;
  style: CSSProperties;
}) {
  const goalie = player.position === "G";
  return (
    <div
      role="tooltip"
      className="pointer-events-none fixed z-30 w-64 rounded-md border border-line bg-surface-2 px-3 py-2 text-xs text-ink-2 shadow-lg"
      style={style}
    >
      <div className="text-sm font-semibold text-ink">{stint.team.name}</div>
      <div className="mt-0.5 flex items-center gap-1.5">
        <span className="h-2 w-2 rounded-sm" style={{ background: leagueColor(stint.league.slug) }} aria-hidden />
        {stint.league.name} · {tierLabel(stint.league.slug)} · {shortSeason(stint.season)}
      </div>
      <div className="mt-1 text-ink-muted">{player.name}</div>
      <div className="tabular mt-1.5 flex flex-wrap gap-x-3">
        <span>
          <b className="text-ink">{fmtInt(stint.GP)}</b> GP
        </span>
        {goalie ? (
          <>
            <span>
              <b className="text-ink">{fmtInt(stint.W)}</b> W
            </span>
            <span>
              <b className="text-ink">{fmtSvp(stint.SVP)}</b> SV%
            </span>
          </>
        ) : (
          <>
            <span>
              <b className="text-ink">
                {stint.G}-{stint.A}-{stint.PTS}
              </b>{" "}
              G-A-PTS
            </span>
            <span>
              <b className="text-ink">{fmtDec(stint.nhle, 1)}</b> NHLe
            </span>
          </>
        )}
      </div>
      {stint.sharedWith.length > 0 && (
        <div className="mt-1.5 border-t border-line pt-1.5">
          Teammates here: <span className="text-ink">{stint.sharedWith.map((id) => names.get(id)).join(", ")}</span>
        </div>
      )}
    </div>
  );
}

/** Light or dark ink for text set inside a colored fill, whichever clears more contrast. */
function labelInk(fill: string) {
  const l = luminance(fill);
  return (luminance(INK) + 0.05) / (l + 0.05) >= (l + 0.05) / (luminance(DARK) + 0.05) ? INK : DARK;
}

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
