import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { ListSkeleton } from "@/components/data-error";
import { MiniServerRow } from "@/components/server-row";
import { TrendingList, TrendUp, trendingRows } from "@/components/trending-list";
import { GAME_IDS, GAMES } from "@/lib/games";
import { getListing } from "@/lib/listing";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Rising RedM and FiveM servers",
  description: "The fastest growing RedM and FiveM servers right now, and the newest servers to reach the rankings. Updated every few minutes.",
  path: "/rising",
});

export default function RisingPage() {
  return (
    <>
      <section className="relative overflow-hidden border-b border-border">
        <div className="hero-shards pointer-events-none absolute inset-0" />
        <div className="relative mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <Breadcrumbs items={[{ name: "Overview", href: "/" }, { name: "Rising servers" }]} />
          <div className="mt-4 flex items-center gap-3">
            <TrendUp className="h-8 w-8 text-live" />
            <h1 className="text-3xl font-bold sm:text-5xl">Rising servers</h1>
          </div>
          <p className="mt-2 max-w-3xl text-muted">
            Servers whose player counts are growing fastest, and the newest ones to reach the rankings. Share it, or use it to
            find a community that is just taking off.
          </p>
        </div>
      </section>
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 sm:px-6 md:grid-cols-2">
        {GAME_IDS.map((id) => (
          <Suspense key={id} fallback={<ListSkeleton rows={10} />}>
            <GameRising game={id} />
          </Suspense>
        ))}
      </div>
    </>
  );
}

async function GameRising({ game }: { game: (typeof GAME_IDS)[number] }) {
  await connection();
  const g = GAMES[game];
  const { data, servers, trending } = await getListing(game);
  const rows = trendingRows(trending?.servers, servers, 10);
  const fresh = servers.filter((s) => s.isNew).slice(0, 10);
  return (
    <div className="flex flex-col gap-6">
      <section className="panel-edge overflow-hidden rounded-xl border border-border bg-surface" style={{ "--edge": g.accent } as React.CSSProperties}>
        <div className="flex items-center justify-between gap-4 border-b border-border px-5 py-3">
          <div className="flex items-center gap-2.5">
            <span className="h-5 w-1 rounded-full" style={{ background: g.accent }} />
            <h2 className="text-sm font-semibold">Fastest growing {g.name} servers</h2>
          </div>
          <Link href={`/${game}?sort=trending`} className="text-xs text-muted hover:text-foreground">Full list →</Link>
        </div>
        {rows.length > 0 ? (
          <>
            <TrendingList rows={rows} />
            {trending && (
              <p className="border-t border-border px-5 py-2.5 text-xs text-subtle">
                Average players over the last {trending.window} against {trending.versus}.
              </p>
            )}
          </>
        ) : (
          <p className="px-5 py-8 text-sm text-muted">
            {data.error ? "The server list is unavailable right now." : "Not enough history yet to spot growth. Check back in a day or two."}
          </p>
        )}
      </section>
      {fresh.length > 0 && (
        <section className="panel-edge overflow-hidden rounded-xl border border-border bg-surface" style={{ "--edge": g.accent } as React.CSSProperties}>
          <h2 className="border-b border-border px-5 py-3 text-sm font-semibold">New in the {g.name} rankings this week</h2>
          <ol>
            {fresh.map((s) => (
              <MiniServerRow key={s.id} server={s} />
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
