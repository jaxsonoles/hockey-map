import { Fragment } from "react";
import { LeagueBadge, PlayerLink } from "@/components/ui";
import { shortSeason } from "@/lib/format";
import { positionGroup } from "@/lib/leagues";
import type { PathStep } from "@/lib/services/teammates";
import type { Player } from "@/lib/types";

export function PlayerCard({ player }: { player: Player }) {
  const group = positionGroup(player.position);
  return (
    <div className="rounded-lg border border-line bg-surface-1 px-4 py-3">
      <PlayerLink id={player.id} name={player.name} className="font-medium" />
      <div className="mt-1 flex flex-wrap items-center gap-x-1.5 text-xs text-ink-2">
        <span className="h-2 w-2 rounded-full" style={{ background: group.color }} aria-hidden />
        {group.label} ({player.position}) · {player.nationality} · b. {player.dateOfBirth.slice(0, 4)}
      </div>
    </div>
  );
}

/** Vertical chain: player card, "teammates on…" connector, next player card. */
export function PathChain({ steps, players }: { steps: PathStep[]; players: Player[] }) {
  const byId = new Map(players.map((p) => [p.id, p]));
  return (
    <ol className="max-w-xl" aria-label="Teammate chain">
      {steps.map((step) => {
        const player = byId.get(step.player.id);
        return (
          <Fragment key={step.player.id}>
            {step.via && (
              <li className="flex items-stretch gap-3 pl-6">
                <span className="w-px shrink-0 bg-axis" aria-hidden />
                <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 py-3 text-xs text-ink-2">
                  Teammates on <span className="text-ink">{step.via.team.name}</span>
                  <LeagueBadge slug={step.via.league.slug} name={step.via.league.name} />
                  <span>·</span>
                  <span className="tabular">{shortSeason(step.via.season.slug)}</span>
                </p>
              </li>
            )}
            <li>
              {player ? (
                <PlayerCard player={player} />
              ) : (
                <div className="rounded-lg border border-line bg-surface-1 px-4 py-3">
                  <PlayerLink id={step.player.id} name={step.player.name} />
                </div>
              )}
            </li>
          </Fragment>
        );
      })}
    </ol>
  );
}
