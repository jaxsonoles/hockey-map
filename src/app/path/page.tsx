import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState, PageHeader } from "@/components/ui";
import { PathChain, PlayerCard } from "@/components/network/path-chain";
import { PathControls } from "@/components/network/path-controls";
import { MAX_PATH_HOPS, networkHref, parseId, pathHref } from "@/components/network/params";
import { getDataProvider } from "@/lib/data";
import { findTeammatePath } from "@/lib/services/teammates";
import type { Player } from "@/lib/types";
import { getExamplePairs } from "./examples";

export const metadata: Metadata = { title: "Connections · Hockey Map" };

export default function PathPage({ searchParams }: PageProps<"/path">) {
  return (
    <>
      <PageHeader
        title="Connections"
        subtitle="Degrees of separation: the shortest chain of teammates linking two players."
      />
      <Suspense fallback={<div className="h-24 animate-pulse rounded-lg border border-line bg-surface-1" />}>
        <PathContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function PathContent({ searchParams }: Pick<PageProps<"/path">, "searchParams">) {
  const sp = await searchParams;
  const fromId = parseId(sp.from);
  const toId = parseId(sp.to);
  const provider = getDataProvider();
  const found = await provider.getPlayers([fromId, toId].filter((id): id is number => id !== null));
  const from = found.find((p) => p.id === fromId) ?? null;
  const to = found.find((p) => p.id === toId) ?? null;
  const ref = (p: Player | null) => (p ? { id: p.id, name: p.name } : null);

  const missing = [
    sp.from !== undefined && !from ? "From" : null,
    sp.to !== undefined && !to ? "To" : null,
  ].filter(Boolean);

  return (
    <div className="space-y-6">
      <PathControls from={ref(from)} to={ref(to)} />
      {missing.length > 0 && (
        <EmptyState>
          Couldn&apos;t find the {missing.join(" and ")} player. Pick {missing.length > 1 ? "them" : "one"} with the search
          above.
        </EmptyState>
      )}
      {from && to ? <PathResult from={from} to={to} /> : <Examples hint={from || to ? "Pick a second player to connect." : null} />}
    </div>
  );
}

async function PathResult({ from, to }: { from: Player; to: Player }) {
  if (from.id === to.id) {
    return (
      <div className="space-y-4">
        <ResultHeading degrees={0} from={from} />
        <p className="text-sm text-ink-2">That&apos;s the same player. Pick two different players to find a chain.</p>
        <div className="max-w-xl">
          <PlayerCard player={from} />
        </div>
      </div>
    );
  }

  const provider = getDataProvider();
  const path = await findTeammatePath(provider, from.id, to.id, MAX_PATH_HOPS);
  if (!path) {
    return (
      <EmptyState>
        No connection within {MAX_PATH_HOPS} teammate hops between {from.name} and {to.name}.
      </EmptyState>
    );
  }
  const players = await provider.getPlayers(path.map((s) => s.player.id));
  return (
    <div className="space-y-4">
      <ResultHeading degrees={path.length - 1} from={from} />
      <PathChain steps={path} players={players} />
    </div>
  );
}

function ResultHeading({ degrees, from }: { degrees: number; from: Player }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-3">
      <h2 className="text-xl font-semibold">
        <span className="tabular">{degrees}</span> degree{degrees === 1 ? "" : "s"} of separation
      </h2>
      <Link href={networkHref(from.id)} className="text-sm text-ink-muted hover:text-ink hover:underline">
        View {from.name} on the network →
      </Link>
    </div>
  );
}

async function Examples({ hint }: { hint: string | null }) {
  const pairs = await getExamplePairs();
  return (
    <div className="space-y-3">
      {hint && <p className="text-sm text-ink-2">{hint}</p>}
      <h2 className="text-sm font-medium text-ink-2">Try these</h2>
      <ul className="grid gap-3 md:grid-cols-3">
        {pairs.map(({ from, to, degrees }) => (
          <li key={`${from.id}-${to.id}`}>
            <Link
              href={pathHref(from.id, to.id)}
              className="block rounded-lg border border-line bg-surface-1 p-4 hover:border-ink-muted"
            >
              <div className="text-ink">
                {from.name} <span className="text-ink-muted">→</span> {to.name}
              </div>
              <div className="mt-1 text-xs text-ink-muted">{degrees} degrees of separation</div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
