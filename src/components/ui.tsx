import Link from "next/link";
import type { ReactNode } from "react";
import { leagueColor } from "@/lib/leagues";

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-ink-2">{subtitle}</p>}
      </div>
      {actions}
    </div>
  );
}

export function Card({ title, children, className = "" }: { title?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-lg border border-line bg-surface-1 p-4 ${className}`}>
      {title && <h2 className="mb-3 text-sm font-medium text-ink-2">{title}</h2>}
      {children}
    </section>
  );
}

/** Headline number. The value stays in ink: identity is never carried by text color. */
export function StatTile({ label, value, hint }: { label: string; value: ReactNode; hint?: ReactNode }) {
  return (
    <div className="rounded-lg border border-line bg-surface-1 p-4">
      <div className="text-xs uppercase tracking-wide text-ink-muted">{label}</div>
      <div className="mt-1 text-2xl font-semibold">{value}</div>
      {hint && <div className="mt-1 text-xs text-ink-2">{hint}</div>}
    </div>
  );
}

/** League chip: the colored dot carries tier identity; the text stays in ink. */
export function LeagueBadge({ slug, name }: { slug: string; name: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded border border-line px-1.5 py-0.5 text-xs text-ink-2">
      <span className="h-2 w-2 rounded-full" style={{ background: leagueColor(slug) }} aria-hidden />
      {name}
    </span>
  );
}

export function PlayerLink({ id, name, className = "" }: { id: number; name: string; className?: string }) {
  return (
    <Link href={`/players/${id}`} className={`text-ink hover:text-accent hover:underline ${className}`}>
      {name}
    </Link>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-line p-8 text-center text-sm text-ink-muted">{children}</div>
  );
}
