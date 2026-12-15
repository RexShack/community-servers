import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { getAllRankings, getRanking } from "@/lib/servers";
import { GAMES, GAME_IDS, type GameId } from "@/lib/games";
import { formatNumber } from "@/lib/format";
import { LatestReviews } from "@/components/latest-reviews";
import { MiniServerRow } from "@/components/server-row";
import { DataError, ListSkeleton } from "@/components/data-error";
import { UpdatedAgo } from "@/components/updated-ago";
import { JsonLd } from "@/components/json-ld";
import { TrendingList, TrendUp, trendingRows } from "@/components/trending-list";
import { getTrending } from "@/lib/stats/queries";
import { getReviewStats } from "@/lib/reviews/queries";
import { DEFAULT_DESCRIPTION, DEFAULT_TITLE, SITE_NAME, absoluteUrl, pageMetadata } from "@/lib/site";

export const metadata: Metadata = {
  ...pageMetadata({
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    path: "/",
  }),
  // The home page shows the full title, not "… · GGShard".
  title: { absolute: DEFAULT_TITLE },
};

const STRUCTURED_DATA = [
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: absoluteUrl("/"),
    description: DEFAULT_DESCRIPTION,
  },
  {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Community server rankings by game",
    itemListElement: GAME_IDS.map((id, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: `Top ${GAMES[id].name} servers`,
      url: absoluteUrl(`/${id}`),
    })),
  },
];

export default function Home() {
  return (
    <>
      <JsonLd data={STRUCTURED_DATA} />
      <section className="relative overflow-hidden border-b border-border">
        <div className="hero-shards pointer-events-none absolute inset-0" />
        <div className="relative mx-auto max-w-6xl px-4 pb-10 pt-12 sm:px-6 sm:pt-16">
          <h1 className="text-4xl font-bold leading-[1.08] sm:text-6xl">
            Find a server <span className="text-accent-2">worth joining</span>
          </h1>
          <p className="mt-4 text-lg text-muted">Community servers, ranked by who&apos;s actually online.</p>
          <Suspense fallback={<Lobby />}>
            <Stats />
          </Suspense>
        </div>
      </section>

      <Suspense fallback={null}>
        <TrendingNow />
      </Suspense>

      <Suspense fallback={null}>
        <LatestReviews />
      </Suspense>

      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-12 sm:px-6 md:grid-cols-2">
        {GAME_IDS.map((id) => (
          <Suspense key={id} fallback={<ListSkeleton />}>
            <TopList game={id} />
          </Suspense>
        ))}
      </div>
    </>
  );
}

type Totals = { players: string; servers: string };

/** Live totals, then one card per game that leads to its ranking. */
function Lobby({
  total,
  games,
  updated,
}: {
  total?: Totals;
  games?: Partial<Record<GameId, Totals>>;
  updated?: React.ReactNode;
}) {
  return (
    <div className="mt-10">
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
        <span className="live-dot h-2 w-2 rounded-full bg-live" />
        <span>
          <strong className="font-display text-base font-bold tabular-nums text-foreground">{total?.players ?? "—"}</strong> players
          on <strong className="font-display text-base font-bold tabular-nums text-foreground">{total?.servers ?? "—"}</strong> servers
          right now
        </span>
        {updated && <span className="text-subtle">{updated}</span>}
      </p>
      <ul className="mt-4 grid grid-cols-2 gap-3">
        {GAME_IDS.map((id) => {
          const g = GAMES[id];
          const t = games?.[id];
          return (
            <li key={id}>
              <Link
                href={`/${id}`}
                className="shard group flex h-full flex-col p-px [--cut:18px]"
                style={{ background: `linear-gradient(160deg, ${g.accent}, var(--border) 55%)` }}
              >
                <span
                  className="shard flex flex-1 flex-col p-4 transition-[filter] [--cut:17px] group-hover:brightness-125 sm:p-5"
                  style={{ background: `linear-gradient(170deg, color-mix(in srgb, ${g.accent} 20%, var(--surface)), var(--surface) 65%)` }}
                >
                  <span className="font-display text-lg font-bold">{g.name}</span>
                  <span className="mt-4 font-display text-3xl font-bold tabular-nums sm:text-4xl">{t?.players ?? "—"}</span>
                  <span className="text-xs text-muted">players online</span>
                  <span className="mt-4 flex flex-wrap justify-between gap-x-2 border-t border-border pt-3 text-xs">
                    <span className="text-muted">{t ? `${t.servers} servers` : games ? "Unavailable" : "Loading"}</span>
                    <span className="font-display font-semibold text-accent-2">View ranking</span>
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

async function Stats() {
  const all = await getAllRankings();
  const ok = GAME_IDS.filter((id) => !all[id].error);
  const totals = (players: number, servers: number) => ({ players: formatNumber(players), servers: formatNumber(servers) });
  const games = Object.fromEntries(ok.map((id) => [id, totals(all[id].totals.players, all[id].totals.servers)]));
  if (ok.length === 0) return <Lobby games={games} />;
  return (
    <Lobby
      total={totals(
        ok.reduce((n, id) => n + all[id].totals.players, 0),
        ok.reduce((n, id) => n + all[id].totals.servers, 0),
      )}
      games={games}
      updated={<UpdatedAgo iso={ok.map((id) => all[id].fetchedAt).sort()[0]} />}
    />
  );
}

async function TopList({ game: id }: { game: GameId }) {
  const [data, reviews] = await Promise.all([getRanking(id), getReviewStats(id)]);
  const game = GAMES[id];
  if (data.error) return <DataError source={game.source.name} />;
  return (
    <section className="panel-edge overflow-hidden rounded-xl border border-border bg-surface" style={{ "--edge": game.accent } as React.CSSProperties}>
      <div className="flex items-center justify-between gap-4 border-b border-border px-4 py-4">
        <div className="flex items-center gap-3">
          <span className="h-8 w-1 rounded-full" style={{ background: game.accent }} />
          <div>
            <h2 className="text-lg font-bold">Top {game.name} servers</h2>
            <p className="text-xs text-muted">{game.title}</p>
          </div>
        </div>
        <Link href={`/${id}`} className="text-sm text-muted hover:text-foreground">
          View all →
        </Link>
      </div>
      <ol>
        {data.servers.slice(0, 10).map((s) => (
          <MiniServerRow key={s.id} server={{ ...s, reviews: reviews[s.id] }} />
        ))}
      </ol>
    </section>
  );
}

/** The fastest growing servers in each game. Left out until there's enough history. */
async function TrendingNow() {
  // Stats are read per request, never while prerendering at build time.
  await connection();
  const games = await Promise.all(
    GAME_IDS.map(async (id) => {
      const [trending, ranking] = await Promise.all([getTrending(id), getRanking(id)]);
      return { id, trending, rows: trendingRows(trending?.servers, ranking.servers, 3) };
    }),
  );
  const shown = games.filter((g) => g.rows.length > 0);
  if (shown.length === 0) return null;
  const t = shown[0].trending!;
  return (
    <section className="mx-auto max-w-6xl px-4 pt-12 sm:px-6">
      <div className="flex items-center gap-2">
        <TrendUp className="h-5 w-5 text-live" />
        <h2 className="text-2xl font-bold">Trending now</h2>
      </div>
      <p className="mt-1 text-sm text-muted">
        Servers growing fastest in each game, by average players over the last {t.window} vs {t.versus}.
      </p>
      <div className="mt-5 grid gap-6 md:grid-cols-2">
        {shown.map(({ id, rows }) => (
          <div key={id} className="panel-edge overflow-hidden rounded-xl border border-border bg-surface" style={{ "--edge": GAMES[id].accent } as React.CSSProperties}>
            <div className="flex items-center justify-between gap-4 border-b border-border px-5 py-3">
              <div className="flex items-center gap-2.5">
                <span className="h-5 w-1 rounded-full" style={{ background: GAMES[id].accent }} />
                <h3 className="text-sm font-semibold">{GAMES[id].name}</h3>
              </div>
              <Link href={`/${id}?sort=trending`} className="text-xs text-muted hover:text-foreground">
                All trending →
              </Link>
            </div>
            <TrendingList rows={rows} />
          </div>
        ))}
      </div>
    </section>
  );
}
