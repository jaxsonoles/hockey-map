"use client";

import { useIdsParam } from "@/components/player-multi-select";

/** Appends a server-computed list of frequent teammates to `?ids=`, up to the cap. */
export function AddTeammatesButton({
  ids,
  teammates,
  playerName,
  max,
}: {
  ids: number[];
  teammates: { id: number; name: string }[];
  playerName: string;
  max: number;
}) {
  const { setIds, pending } = useIdsParam();
  const room = max - ids.length;
  const toAdd = teammates.filter((t) => !ids.includes(t.id)).slice(0, Math.max(0, room));
  const disabled = pending || toAdd.length === 0;

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => setIds([...ids, ...toAdd.map((t) => t.id)])}
      title={toAdd.length ? `Adds ${toAdd.map((t) => t.name).join(", ")}` : undefined}
      className="rounded-md border border-line bg-surface-2 px-3 py-2 text-sm text-ink hover:border-accent disabled:cursor-not-allowed disabled:opacity-50"
    >
      {room <= 0
        ? `Timeline is full (${max} players)`
        : toAdd.length
          ? `Add ${playerName}'s top ${toAdd.length} teammate${toAdd.length > 1 ? "s" : ""}`
          : `No more teammates of ${playerName} to add`}
    </button>
  );
}
