import Link from "next/link";
import { Suspense } from "react";
import { getRankings } from "@/lib/servers";
import { GAMES, GAME_IDS } from "@/lib/games";
import { formatNumber } from "@/lib/format";
import { ServerRow } from "@/components/server-row";
import { DataError, ListSkeleton } from "@/components/data-error";

export default function Home() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
      <section className="max-w-2xl">
        <h1 className="font-display text-4xl leading-tight sm:text-5xl">Find your next community server</h1>
        <p className="mt-4 text-lg text-muted">
          Live rankings of RedM and FiveM roleplay servers, ordered by how many players are on right now.
        </p>
      </section>

      <Suspense fallback={<HomeFallback />}>
        <HomeRankings />
      </Suspense>
    </div>
  );
}

function HomeFallback() {
  return (
    <div className="mt-10 grid gap-6 lg:grid-cols-2">
      <ListSkeleton />
      <ListSkeleton />
    </div>
  );
}

async function HomeRankings() {
  const data = await getRankings();
  if (data.error) {
    return (
      <div className="mt-10">
        <DataError message={data.error} />
      </div>
    );
  }
  return (
    <div className="mt-10 grid gap-6 lg:grid-cols-2">
      {GAME_IDS.map((id) => {
        const game = GAMES[id];
        const totals = data.totals[id];
        return (
          <section key={id} className="rounded-2xl border border-border bg-surface/60 p-4 sm:p-5">
            <div className="flex items-end justify-between gap-4 px-2">
              <div>
                <p className="text-xs uppercase tracking-widest" style={{ color: game.accent }}>
                  {game.title}
                </p>
                <h2 className="font-display text-2xl">{game.name}</h2>
              </div>
              <div className="text-right text-sm text-muted">
                <p>
                  <span className="font-semibold text-foreground">{formatNumber(totals.players)}</span> players
                </p>
                <p>{formatNumber(totals.servers)} servers online</p>
              </div>
            </div>
            <ol className="mt-3 flex flex-col">
              {data.servers[id].slice(0, 10).map((s) => (
                <ServerRow key={s.id} server={s} compact />
              ))}
            </ol>
            <Link
              href={`/${id}`}
              className="mt-3 block rounded-lg border border-border py-2.5 text-center text-sm hover:border-muted"
            >
              See the full {game.name} ranking →
            </Link>
          </section>
        );
      })}
    </div>
  );
}
