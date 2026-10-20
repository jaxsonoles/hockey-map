import Link from "next/link";
import { Suspense } from "react";
import { cacheLife } from "next/cache";
import { getDataProvider } from "@/lib/data";
import { fmtDec, fmtInt, shortSeason } from "@/lib/format";
import { Card, LeagueBadge, PlayerLink } from "@/components/ui";
import { HomeSearch } from "@/components/players/home-search";
import { CURRENT_SEASON, topProspects } from "@/components/players/queries";

const FEATURES = [
  { href: "/players", title: "Explore", text: "Filter every player by league, position, nationality and birth year." },
  { href: "/network", title: "Network", text: "See who a player has shared a locker room with, and who those teammates played with." },
  { href: "/path", title: "Connections", text: "Find the shortest teammate chain linking any two players." },
  { href: "/timeline", title: "Timeline", text: "Line up careers season by season to see where paths crossed." },
  { href: "/compare", title: "Compare", text: "Put up to four players side by side, from stats to development curves." },
];

export default function Home() {
  return (
    <div className="space-y-10">
      <section className="space-y-4 pt-4">
        <h1 className="text-3xl font-semibold tracking-tight">Map players by teams and timelines</h1>
        <p className="max-w-2xl text-ink-2">
          Trace every team a player has suited up for, see who they played with, and measure their development against
          peers born the same year.
        </p>
        <HomeSearch />
      </section>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {FEATURES.map((f) => (
          <Link
            key={f.href}
            href={f.href}
            className="rounded-lg border border-line bg-surface-1 p-4 transition-colors hover:border-accent"
          >
            <div className="font-medium">{f.title}</div>
            <p className="mt-1 text-sm text-ink-2">{f.text}</p>
          </Link>
        ))}
      </section>

      <Card
        title={
          <>
            Top prospects · {shortSeason(CURRENT_SEASON.slug)}{" "}
            <span className="text-ink-muted">
              skaters aged 20 or under, ranked by NHL-equivalent points per 82 games (min 10 GP)
            </span>
          </>
        }
      >
        <Suspense fallback={<p className="text-sm text-ink-muted">Loading prospects…</p>}>
          <ProspectsTable />
        </Suspense>
      </Card>
    </div>
  );
}

async function getProspects() {
  "use cache";
  cacheLife("hours");
  return topProspects(getDataProvider());
}

async function ProspectsTable() {
  const prospects = await getProspects();
  if (prospects.length === 0) return <p className="text-sm text-ink-muted">No qualifying prospects this season.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="text-left text-xs text-ink-muted">
          <tr className="border-b border-line">
            <th className="py-2 pr-3 font-normal">#</th>
            <th className="py-2 pr-3 font-normal">Player</th>
            <th className="py-2 pr-3 text-right font-normal">Age</th>
            <th className="py-2 pr-3 font-normal">Pos</th>
            <th className="py-2 pr-3 font-normal">League</th>
            <th className="py-2 pr-3 text-right font-normal">PPG</th>
            <th className="py-2 text-right font-normal">NHLe</th>
          </tr>
        </thead>
        <tbody className="tabular">
          {prospects.map((p, i) => (
            <tr key={p.player.id} className="border-b border-line last:border-0">
              <td className="py-2 pr-3 text-ink-muted">{i + 1}</td>
              <td className="py-2 pr-3">
                <PlayerLink id={p.player.id} name={p.player.name} />
              </td>
              <td className="py-2 pr-3 text-right">{p.age}</td>
              <td className="py-2 pr-3 text-ink-2">{p.player.position}</td>
              <td className="py-2 pr-3">
                <LeagueBadge slug={p.league.slug} name={p.league.name} />
              </td>
              <td className="py-2 pr-3 text-right">{fmtDec(p.ppg)}</td>
              <td className="py-2 text-right font-medium">{fmtInt(p.nhle)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
