import Link from "next/link";
import { EmptyState } from "@/components/ui";

export default function PlayerNotFound() {
  return (
    <EmptyState>
      <p className="text-base text-ink">Player not found</p>
      <p className="mt-1">
        That id isn&apos;t in the dataset.{" "}
        <Link href="/players" className="text-accent hover:underline">
          Explore players
        </Link>
      </p>
    </EmptyState>
  );
}
