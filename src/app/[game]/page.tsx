import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getRankings } from "@/lib/servers";
import { GAMES, GAME_IDS, isGameId, type GameId } from "@/lib/games";
import { formatNumber } from "@/lib/format";
import { ServerTable } from "@/components/server-table";
import { DataError, ListSkeleton } from "@/components/data-error";

export function generateStaticParams() {
  return GAME_IDS.map((game) => ({ game }));
}

export async function generateMetadata({ params }: PageProps<"/[game]">): Promise<Metadata> {
  const { game } = await params;
  if (!isGameId(game)) return {};
  const g = GAMES[game];
  return {
    title: `Top ${g.name} servers`,
    description: `Live ranking of ${g.name} (${g.title}) community servers by players online.`,
  };
}

export default async function GamePage({ params }: PageProps<"/[game]">) {
  const { game } = await params;
  if (!isGameId(game)) notFound();
  const g = GAMES[game];
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <p className="text-xs uppercase tracking-widest" style={{ color: g.accent }}>
        {g.title}
      </p>
      <h1 className="font-display text-4xl">Top {g.name} servers</h1>
      <Suspense fallback={<div className="mt-8"><ListSkeleton rows={12} /></div>}>
        <Rankings game={game} />
      </Suspense>
    </div>
  );
}

async function Rankings({ game }: { game: GameId }) {
  const data = await getRankings();
  if (data.error) {
    return (
      <div className="mt-8">
        <DataError message={data.error} />
      </div>
    );
  }
  const totals = data.totals[game];
  return (
    <>
      <p className="mt-2 text-muted">
        {formatNumber(totals.players)} players across {formatNumber(totals.servers)} servers right now.
      </p>
      <div className="mt-8">
        <ServerTable servers={data.servers[game]} />
      </div>
    </>
  );
}
