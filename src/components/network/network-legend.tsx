import { POSITION_GROUPS } from "@/lib/leagues";

/** Color key for nodes plus the size/width encodings, since identity is never color alone. */
export function NetworkLegend() {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-ink-2">
      <ul className="flex flex-wrap items-center gap-x-4 gap-y-1" aria-label="Node color: position">
        {POSITION_GROUPS.map((g) => (
          <li key={g.id} className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: g.color }} aria-hidden />
            {g.label}
          </li>
        ))}
      </ul>
      <span className="flex items-center gap-1.5">
        <span className="h-3 w-3 rounded-full bg-ink-muted ring-2 ring-ink ring-offset-1 ring-offset-surface-1" aria-hidden />
        Center player
      </span>
      <span className="flex items-center gap-1.5">
        <span className="h-1.5 w-1.5 rounded-full bg-ink-muted opacity-60" aria-hidden />
        Two hops away
      </span>
      <span className="flex items-center gap-1.5">
        <span className="h-[3px] w-5 rounded-full bg-ink-muted" aria-hidden />
        Thicker line = more seasons together
      </span>
    </div>
  );
}
