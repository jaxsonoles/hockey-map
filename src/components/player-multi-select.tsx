"use client";

import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import { PlayerPicker } from "@/components/player-picker";

/** Replaces `?ids=` on the current route, keeping every other param. Commas stay unencoded. */
export function useIdsParam() {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();

  const setIds = (ids: number[]) => {
    const params = new URLSearchParams(window.location.search);
    params.delete("ids");
    const qs = [params.toString(), ids.length ? `ids=${ids.join(",")}` : ""].filter(Boolean).join("&");
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  };
  return { setIds, pending };
}

interface PlayerMultiSelectProps {
  selected: { id: number; name: string }[];
  max: number;
  /** Optional identity swatch per chip, by position (compare page series colors). */
  colors?: readonly string[];
}

export function PlayerMultiSelect({ selected, max, colors }: PlayerMultiSelectProps) {
  const { setIds, pending } = useIdsParam();
  const ids = selected.map((p) => p.id);
  const full = ids.length >= max;

  return (
    <div className={`flex flex-wrap items-center gap-2 transition-opacity ${pending ? "opacity-60" : ""}`}>
      {selected.map((p, i) => (
        <span
          key={p.id}
          className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-2 py-1 pl-3 pr-1 text-sm text-ink"
        >
          {colors?.[i] && <span className="h-2.5 w-2.5 rounded-sm" style={{ background: colors[i] }} aria-hidden />}
          {p.name}
          <button
            type="button"
            onClick={() => setIds(ids.filter((id) => id !== p.id))}
            aria-label={`Remove ${p.name}`}
            className="flex h-5 w-5 items-center justify-center rounded-full text-ink-muted hover:bg-surface-1 hover:text-ink"
          >
            ×
          </button>
        </span>
      ))}
      {full ? (
        <span className="text-xs text-ink-muted">Maximum of {max} players</span>
      ) : (
        <PlayerPicker
          className="w-64"
          placeholder={selected.length ? "Add a player…" : "Search players…"}
          exclude={ids}
          onSelect={(player) => setIds([...ids, player.id].slice(0, max))}
        />
      )}
    </div>
  );
}
