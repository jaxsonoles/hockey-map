"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { Paginated, Player } from "@/lib/types";

interface PlayerPickerProps {
  onSelect: (player: Player) => void;
  placeholder?: string;
  /** Player ids to hide from results (e.g. already selected). */
  exclude?: number[];
  autoFocus?: boolean;
  className?: string;
}

/** Typeahead over GET /api/players. Keyboard: arrows to move, Enter to pick, Escape to close. */
export function PlayerPicker({
  onSelect,
  placeholder = "Search players…",
  exclude = [],
  autoFocus,
  className = "",
}: PlayerPickerProps) {
  const [query, setQuery] = useState("");
  const [fetched, setFetched] = useState<Player[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const listId = useId();
  const excludeKey = exclude.join(",");
  const requestSeq = useRef(0);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) return;
    const seq = ++requestSeq.current;
    const timer = setTimeout(async () => {
      const res = await fetch(`/api/players?q=${encodeURIComponent(q)}&limit=10`);
      if (!res.ok || seq !== requestSeq.current) return;
      const body: Paginated<Player> = await res.json();
      const hidden = new Set(excludeKey ? excludeKey.split(",").map(Number) : []);
      setFetched(body.data.filter((p) => !hidden.has(p.id)));
      setActive(0);
      setOpen(true);
    }, 150);
    return () => clearTimeout(timer);
  }, [query, excludeKey]);

  // Results only show for a query of 2+ characters; stale fetches are dropped by requestSeq.
  const results = query.trim().length >= 2 ? fetched : [];

  const choose = (player: Player) => {
    onSelect(player);
    setQuery("");
    setFetched([]);
    setOpen(false);
  };

  return (
    <div className={`relative ${className}`}>
      <input
        type="search"
        role="combobox"
        aria-expanded={open && results.length > 0}
        aria-controls={listId}
        aria-autocomplete="list"
        autoFocus={autoFocus}
        value={query}
        placeholder={placeholder}
        onChange={(e) => setQuery(e.target.value)}
        onFocus={() => results.length && setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((i) => Math.min(i + 1, results.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((i) => Math.max(i - 1, 0));
          } else if (e.key === "Enter" && results[active]) {
            e.preventDefault();
            choose(results[active]);
          } else if (e.key === "Escape") {
            setOpen(false);
          }
        }}
        className="w-full rounded-md border border-line bg-surface-2 px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
      />
      {open && results.length > 0 && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-20 mt-1 max-h-72 w-full overflow-auto rounded-md border border-line bg-surface-2 py-1 shadow-lg"
        >
          {results.map((p, i) => (
            <li
              key={p.id}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => {
                e.preventDefault();
                choose(p);
              }}
              onMouseEnter={() => setActive(i)}
              className={`flex cursor-pointer items-center justify-between px-3 py-1.5 text-sm ${
                i === active ? "bg-surface-1 text-ink" : "text-ink-2"
              }`}
            >
              <span>{p.name}</span>
              <span className="text-xs text-ink-muted">
                {p.position} · {p.nationality} · {p.dateOfBirth.slice(0, 4)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
