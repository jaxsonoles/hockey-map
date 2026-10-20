"use client";

import { useRouter } from "next/navigation";
import { PlayerPicker } from "@/components/player-picker";
import { networkHref } from "./params";

export function NetworkPicker({ depth = 1, placeholder }: { depth?: 1 | 2; placeholder?: string }) {
  const router = useRouter();
  return (
    <PlayerPicker
      placeholder={placeholder ?? "Search a player to center the network…"}
      onSelect={(p) => router.push(networkHref(p.id, depth))}
      className="w-full max-w-md"
    />
  );
}
