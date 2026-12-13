import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { getAllRankings, getRanking } from "@/lib/servers";
import { GAMES, GAME_IDS, SOURCES, type GameId } from "@/lib/games";
import { formatNumber } from "@/lib/format";
import { MiniServerRow } from "@/components/server-row";
import { DataError, ListSkeleton } from "@/components/data-error";
import { UpdatedAgo } from "@/components/updated-ago";
import { JsonLd } from "@/components/json-ld";
import { TrendingList, TrendUp, trendingRows } from "@/components/trending-list";
import { getTrending } from "@/lib/stats/queries";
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
        <div className="bg-grid pointer-events-none absolute inset-0" />
        <div className="relative mx-auto max-w-6xl px-4 pb-12 pt-16 sm:px-6 sm:pt-20">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-xs text-muted">
            <span className="live-dot h-1.5 w-1.5 rounded-full bg-live" />
            Live player counts from {SOURCES.map((s) => s.name).join(" and ")}
          </span>
          <h1 className="mt-5 max-w-3xl text-4xl font-semibold tracking-tight sm:text-5xl">
            The most played {listOf(GAME_IDS.map((id) => GAMES[id].name))} community servers
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-muted">
            Compare communities by who&apos;s actually online. Search by name, tag, map or language, then jump
            straight into the game.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            {GAME_IDS.map((id, i) => (
              <Link
                key={id}
                href={`/${id}`}
                className={
                  i === 0
                    ? "rounded-lg bg-foreground px-4 py-2.5 text-sm font-medium text-background transition hover:bg-white"
                    : "rounded-lg border border-border-strong bg-surface px-4 py-2.5 text-sm font-medium transition hover:bg-surface-2"
                }
              >
                Browse {GAMES[id].name} servers
              </Link>
            ))}
          </div>
          <Suspense fallback={<StatsFallback />}>
            <Stats />
          </Suspense>
        </div>
      </section>

      <Suspense fallback={null}>
        <TrendingNow />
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

function listOf(names: string[]) {
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : (names[0] ?? "");
}

function StatCard({ label, value, hint }: { label: string; value: string; hint?: React.ReactNode }) {
  return (
    <div className="bg-surface px-5 py-4">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums tracking-tight">{value}</p>
      {hint && <p className="mt-1 text-xs text-subtle">{hint}</p>}
    </div>
  );
}

function StatsGrid({ children }: { children: React.ReactNode }) {
  return (
    <div className="mt-12 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-3 lg:grid-cols-6">
      {children}
    </div>
  );
}

const STAT_LABELS = ["Players online", "Servers online", ...GAME_IDS.map((id) => `${GAMES[id].name} players`)];

function StatsFallback() {
  return (
    <StatsGrid>
      {STAT_LABELS.map((l) => (
        <StatCard key={l} label={l} value="—" />
      ))}
    </StatsGrid>
  );
}

async function Stats() {
  const all = await getAllRankings();
  const ok = GAME_IDS.filter((id) => !all[id].error);
  if (ok.length === 0) return <StatsFallback />;
  const players = ok.reduce((n, id) => n + all[id].totals.players, 0);
  const servers = ok.reduce((n, id) => n + all[id].totals.servers, 0);
  const fetchedAt = ok.map((id) => all[id].fetchedAt).sort()[0];
  return (
    <StatsGrid>
      <StatCard label="Players online" value={formatNumber(players)} hint={<UpdatedAgo iso={fetchedAt} />} />
      <StatCard label="Servers online" value={formatNumber(servers)} hint={`Across ${ok.length} games`} />
      {GAME_IDS.map((id) => (
        <StatCard
          key={id}
          label={`${GAMES[id].name} players`}
          value={all[id].error ? "—" : formatNumber(all[id].totals.players)}
          hint={all[id].error ? "Unavailable" : `${formatNumber(all[id].totals.servers)} servers`}
        />
      ))}
    </StatsGrid>
  );
}

async function TopList({ game: id }: { game: GameId }) {
  const data = await getRanking(id);
  const game = GAMES[id];
  if (data.error) return <DataError source={game.source.name} message={data.error} />;
  return (
    <section className="overflow-hidden rounded-xl border border-border bg-surface">
      <div className="flex items-center justify-between gap-4 border-b border-border px-4 py-4">
        <div className="flex items-center gap-3">
          <span className="h-8 w-1 rounded-full" style={{ background: game.accent }} />
          <div>
            <h2 className="font-semibold tracking-tight">Top {game.name} servers</h2>
            <p className="text-xs text-muted">{game.title}</p>
          </div>
        </div>
        <Link href={`/${id}`} className="text-sm text-muted hover:text-foreground">
          View all →
        </Link>
      </div>
      <ol>
        {data.servers.slice(0, 10).map((s) => (
          <MiniServerRow key={s.id} server={s} />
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
        <h2 className="text-xl font-semibold tracking-tight">Trending now</h2>
      </div>
      <p className="mt-1 text-sm text-muted">
        Servers growing fastest in each game, by average players over the last {t.window} vs {t.versus}.
      </p>
      <div className="mt-5 grid gap-6 md:grid-cols-2">
        {shown.map(({ id, rows }) => (
          <div key={id} className="overflow-hidden rounded-xl border border-border bg-surface">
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
