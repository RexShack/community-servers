import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { getRanking } from "@/lib/servers";
import { GAMES, GAME_IDS, isGameId, type GameId } from "@/lib/games";
import { formatNumber } from "@/lib/format";
import { ServerTable } from "@/components/server-table";
import { MiniServerRow } from "@/components/server-row";
import { DataError, ListSkeleton } from "@/components/data-error";
import { UpdatedAgo } from "@/components/updated-ago";
import { GameInsights } from "@/components/game-insights";
import { getRanksDayAgo, getTrending } from "@/lib/stats/queries";
import { getBoostCounts } from "@/lib/boosts/queries";
import { getReviewStats } from "@/lib/reviews/queries";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { JsonLd } from "@/components/json-ld";
import { absoluteUrl, pageMetadata } from "@/lib/site";

export function generateStaticParams() {
  return GAME_IDS.map((game) => ({ game }));
}

export async function generateMetadata({ params }: PageProps<"/[game]">): Promise<Metadata> {
  const { game } = await params;
  if (!isGameId(game)) return {};
  const g = GAMES[game];
  const full = g.title !== g.name ? `${g.name} (${g.title})` : g.name;
  return pageMetadata({
    title: `Top ${g.name} servers: live ${g.title !== g.name ? `${g.title} ` : ""}server list`,
    description: `The most popular ${full} community servers right now, ranked live by players online. Compare player counts, tags and languages, then join in one click.`,
    path: `/${game}`,
  });
}

export default async function GamePage({ params, searchParams }: PageProps<"/[game]">) {
  const { game } = await params;
  if (!isGameId(game)) notFound();
  const g = GAMES[game];
  const breadcrumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Overview", item: absoluteUrl("/") },
      { "@type": "ListItem", position: 2, name: `${g.name} servers`, item: absoluteUrl(`/${game}`) },
    ],
  };
  return (
    <>
      <JsonLd data={breadcrumbs} />
      <section className="relative overflow-hidden border-b border-border">
        <div className="hero-shards pointer-events-none absolute inset-0" />
        <div className="relative mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <Breadcrumbs items={[{ name: "Overview", href: "/" }, { name: g.name }]} />
          <div className="mt-4 flex flex-wrap items-end justify-between gap-6">
            <div>
              <div className="flex items-center gap-3">
                <span className="h-10 w-2 -skew-x-12" style={{ background: g.accent }} />
                <h1 className="text-3xl font-bold sm:text-5xl">Top {g.name} servers</h1>
              </div>
              <p className="mt-2 text-muted">
                {g.title} community servers, ranked by players online. Data from{" "}
                <a href={g.source.url} target="_blank" rel="noopener noreferrer" className="underline decoration-border-strong underline-offset-2 hover:text-foreground">
                  {g.source.name}
                </a>
                .
              </p>
            </div>
            <Suspense fallback={<SummaryFallback />}>
              <Summary game={game} />
            </Suspense>
          </div>
        </div>
      </section>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <Suspense fallback={<div className="mb-8 h-[318px] animate-pulse rounded-xl border border-border bg-surface" />}>
          <GameInsights game={game} />
        </Suspense>
        <Suspense fallback={<ListSkeleton rows={12} />}>
          <Rankings game={game} searchParams={searchParams} />
        </Suspense>
      </div>
    </>
  );
}

/** Same shape as Summary, so the header doesn't jump when the numbers arrive. */
function SummaryFallback() {
  return (
    <dl className="flex gap-8 text-sm">
      <div>
        <dt className="text-muted">Players</dt>
        <dd className="mt-0.5 font-display text-2xl font-bold tabular-nums">—</dd>
      </div>
      <div>
        <dt className="text-muted">Servers</dt>
        <dd className="mt-0.5 font-display text-2xl font-bold tabular-nums">—</dd>
      </div>
    </dl>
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
        <dd className="mt-0.5 font-display text-2xl font-bold tabular-nums">{formatNumber(t.players)}</dd>
      </div>
      <div>
        <dt className="text-muted">Servers</dt>
        <dd className="mt-0.5 font-display text-2xl font-bold tabular-nums">{formatNumber(t.servers)}</dd>
      </div>
      <div className="hidden sm:block">
        <dt className="text-muted">Status</dt>
        <dd className="mt-1.5 text-xs text-muted"><UpdatedAgo iso={data.fetchedAt} /></dd>
      </div>
    </dl>
  );
}

async function Rankings({
  game,
  searchParams,
}: {
  game: GameId;
  searchParams: PageProps<"/[game]">["searchParams"];
}) {
  // Rank movement needs the database, which is only read per request, never at build time.
  await connection();
  // ?sort=trending (linked from the home page's "Trending now") opens the table on that sort.
  const initialSort = (await searchParams).sort === "trending" ? "trending" : undefined;
  const [data, before, boosts, trending, reviews] = await Promise.all([
    getRanking(game),
    getRanksDayAgo(game),
    getBoostCounts(game),
    getTrending(game),
    getReviewStats(game),
  ]);
  if (data.error) return <DataError source={GAMES[game].source.name} message={data.error} />;
  // Movement since yesterday, when there's a day of history to compare with.
  const ranked = before
    ? data.servers.map((s) => ({ ...s, rankChange: before[s.id] ? before[s.id] - s.rank : null }))
    : data.servers;
  // Member boosts, for the "Most boosted" sort and the badge on each row.
  // Trending growth, for the "Trending" sort and the badge on each row.
  const trend = new Map(
    (trending?.servers ?? []).map((t, i) => [t.id, { change: t.change, place: i + 1 }] as const),
  );
  const servers = ranked.map((s) => ({ ...s, boosts: boosts[s.id] ?? 0, trending: trend.get(s.id), reviews: reviews[s.id] }));
  const list = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `Top ${GAMES[game].name} servers`,
    itemListOrder: "https://schema.org/ItemListOrderDescending",
    numberOfItems: Math.min(servers.length, 50),
    itemListElement: servers.slice(0, 50).map((s) => ({
      "@type": "ListItem",
      position: s.rank,
      name: s.name,
      url: absoluteUrl(`/${game}/${s.id}`),
    })),
  };
  return (
    <>
      <JsonLd data={list} />
      {servers.some((s) => s.featured) && (
        <section className="panel-edge mb-8 overflow-hidden rounded-xl border border-border bg-surface">
          <h2 className="border-b border-border px-4 py-3 text-sm font-semibold">Featured</h2>
          <ol>
            {servers.filter((s) => s.featured).map((s) => (
              <MiniServerRow key={s.id} server={s} />
            ))}
          </ol>
        </section>
      )}
      <ServerTable
        servers={servers}
        initialSort={trending ? initialSort : undefined}
        trendingNote={trending ? `average players, last ${trending.window} vs ${trending.versus}` : null}
      />
    </>
  );
}
