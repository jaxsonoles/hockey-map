"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { PlayerPicker } from "@/components/player-picker";
import type { PlayerRef } from "@/lib/types";
import { pathHref } from "./params";

/** From/To pickers that write the selection to the URL (?from=&to=). */
export function PathControls({ from, to }: { from: PlayerRef | null; to: PlayerRef | null }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const go = (f: PlayerRef | null, t: PlayerRef | null) =>
    startTransition(() => router.push(pathHref(f?.id ?? null, t?.id ?? null)));

  return (
    <div className={`flex flex-col gap-3 md:flex-row md:items-end ${pending ? "opacity-70" : ""}`}>
      <Slot label="From" player={from} exclude={to} onPick={(p) => go(p, to)} onClear={() => go(null, to)} />
      <button
        type="button"
        onClick={() => go(to, from)}
        disabled={!from && !to}
        aria-label="Swap From and To"
        title="Swap"
        className="self-start rounded-md border border-line px-3 py-2 text-sm text-ink-2 hover:bg-surface-2 hover:text-ink disabled:opacity-40 md:self-auto"
      >
        ⇄ Swap
      </button>
      <Slot label="To" player={to} exclude={from} onPick={(p) => go(from, p)} onClear={() => go(from, null)} />
    </div>
  );
}

function Slot({
  label,
  player,
  exclude,
  onPick,
  onClear,
}: {
  label: string;
  player: PlayerRef | null;
  exclude: PlayerRef | null;
  onPick: (p: PlayerRef) => void;
  onClear: () => void;
}) {
  return (
    <div className="flex-1">
      <div className="mb-1 text-xs uppercase tracking-wide text-ink-muted">{label}</div>
      {player ? (
        <div className="flex items-center justify-between gap-2 rounded-md border border-line bg-surface-2 px-3 py-2 text-sm">
          <span className="truncate text-ink">{player.name}</span>
          <button
            type="button"
            onClick={onClear}
            aria-label={`Clear ${label} player`}
            className="text-xs text-ink-muted hover:text-ink"
          >
            Clear ✕
          </button>
        </div>
      ) : (
        <PlayerPicker
          placeholder={`${label} player…`}
          exclude={exclude ? [exclude.id] : []}
          onSelect={(p) => onPick({ id: p.id, name: p.name })}
        />
      )}
    </div>
  );
}
