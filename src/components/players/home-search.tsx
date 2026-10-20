"use client";

import { useRouter } from "next/navigation";
import { PlayerPicker } from "@/components/player-picker";

export function HomeSearch() {
  const router = useRouter();
  return (
    <PlayerPicker
      placeholder="Search a player by name…"
      onSelect={(player) => router.push(`/players/${player.id}`)}
      className="max-w-md"
    />
  );
}
