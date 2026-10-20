import type { ReactNode } from "react";

export const AXIS_TICK = { fill: "var(--ink-muted)", fontSize: 12 };
export const AXIS_LINE = { stroke: "var(--axis)" };

export function TooltipBox({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <div className="min-w-40 rounded-md border border-line bg-surface-2 px-3 py-2 text-xs shadow-lg">
      <div className="mb-1 text-ink-2">{title}</div>
      <div className="space-y-0.5">{children}</div>
    </div>
  );
}

/** Tooltip row: value leads in strong ink, label follows; a short line key carries series identity. */
export function TooltipRow({ color, value, label }: { color?: string; value: ReactNode; label: ReactNode }) {
  return (
    <div className="flex items-center gap-2">
      {color && <span className="h-0.5 w-3 rounded" style={{ background: color }} aria-hidden />}
      <span className="tabular font-semibold text-ink">{value}</span>
      <span className="text-ink-muted">{label}</span>
    </div>
  );
}

export type LegendKey = "line" | "dashed" | "band" | "rect";

export function Legend({ items }: { items: { label: string; color: string; key: LegendKey }[] }) {
  return (
    <ul className="mb-2 flex flex-wrap gap-4 text-xs text-ink-2">
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-1.5">
          <LegendSwatch color={item.color} kind={item.key} />
          {item.label}
        </li>
      ))}
    </ul>
  );
}

function LegendSwatch({ color, kind }: { color: string; kind: LegendKey }) {
  if (kind === "rect") return <span className="h-2.5 w-2.5 rounded-sm" style={{ background: color }} aria-hidden />;
  if (kind === "band") return <span className="h-2.5 w-4 rounded-sm opacity-30" style={{ background: color }} aria-hidden />;
  return (
    <svg width="16" height="4" aria-hidden>
      <line
        x1="0"
        y1="2"
        x2="16"
        y2="2"
        stroke={color}
        strokeWidth="2"
        strokeDasharray={kind === "dashed" ? "4 3" : undefined}
      />
    </svg>
  );
}
