import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { getRanking } from "@/lib/servers";
import { GAMES, GAME_IDS, isGameId, type GameId } from "@/lib/games";
import { formatNumber } from "@/lib/format";
import { ServerTable } from "@/components/server-table";
import { DataError, ListSkeleton } from "@/components/data-error";
import { UpdatedAgo } from "@/components/updated-ago";
import { GameInsights } from "@/components/game-insights";
import { getRanksDayAgo } from "@/lib/stats/queries";

export function generateStaticParams() {
  return GAME_IDS.map((game) => ({ game }));
}

export async function generateMetadata({ params }: PageProps<"/[game]">): Promise<Metadata> {
  const { game } = await params;
  if (!isGameId(game)) return {};
  const g = GAMES[game];
  return {
    title: `Top ${g.name} servers`,
    description: `Live ranking of ${g.name}${g.title !== g.name ? ` (${g.title})` : ""} community servers by players online.`,
  };
}

export default async function GamePage({ params }: PageProps<"/[game]">) {
  const { game } = await params;
  if (!isGameId(game)) notFound();
  const g = GAMES[game];
  return (
    <>
      <section className="border-b border-border">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <nav className="text-sm text-muted">
            <Link href="/" className="hover:text-foreground">Overview</Link>
            <span className="mx-2 text-subtle">/</span>
            <span className="text-foreground">{g.name}</span>
          </nav>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-6">
            <div>
              <div className="flex items-center gap-3">
                <span className="h-9 w-1 rounded-full" style={{ background: g.accent }} />
                <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Top {g.name} servers</h1>
              </div>
              <p className="mt-2 text-muted">
                {g.title} community servers, ranked by players online. Data from{" "}
                <a href={g.source.url} target="_blank" rel="noopener noreferrer" className="underline decoration-border-strong underline-offset-2 hover:text-foreground">
                  {g.source.name}
                </a>
                .
              </p>
            </div>
            <Suspense fallback={null}>
              <Summary game={game} />
            </Suspense>
          </div>
        </div>
      </section>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <Suspense fallback={null}>
          <GameInsights game={game} />
        </Suspense>
        <Suspense fallback={<ListSkeleton rows={12} />}>
          <Rankings game={game} />
        </Suspense>
      </div>
    </>
  );
}

async function Summary({ game }: { game: GameId }) {
  const data = await getRanking(game);
  if (data.error) return null;
  const t = data.totals;
  return (
    <dl className="flex gap-8 text-sm">
      <div>
        <dt className="text-muted">Players</dt>
        <dd className="mt-0.5 text-xl font-semibold tabular-nums">{formatNumber(t.players)}</dd>
      </div>
      <div>
        <dt className="text-muted">Servers</dt>
        <dd className="mt-0.5 text-xl font-semibold tabular-nums">{formatNumber(t.servers)}</dd>
      </div>
      <div className="hidden sm:block">
        <dt className="text-muted">Status</dt>
        <dd className="mt-1.5 text-xs text-muted"><UpdatedAgo iso={data.fetchedAt} /></dd>
      </div>
    </dl>
  );
}

async function Rankings({ game }: { game: GameId }) {
  // Rank movement needs the database, which is only read per request, never at build time.
  await connection();
  const [data, before] = await Promise.all([getRanking(game), getRanksDayAgo(game)]);
  if (data.error) return <DataError source={GAMES[game].source.name} message={data.error} />;
  // Movement since yesterday, when there's a day of history to compare with.
  const servers = before
    ? data.servers.map((s) => ({ ...s, rankChange: before[s.id] ? before[s.id] - s.rank : null }))
    : data.servers;
  return <ServerTable servers={servers} boosts={GAMES[game].boosts} />;
}
