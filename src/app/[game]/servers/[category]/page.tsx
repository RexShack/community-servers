import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { DataError, ListSkeleton } from "@/components/data-error";
import { JsonLd } from "@/components/json-ld";
import { ServerTable } from "@/components/server-table";
import { categoriesFor, findCategory, MIN_INDEXED } from "@/lib/categories";
import { formatNumber } from "@/lib/format";
import { GAME_IDS, GAMES, isGameId, type GameId } from "@/lib/games";
import { getListing } from "@/lib/listing";
import { getRanking } from "@/lib/servers";
import { absoluteUrl, pageMetadata } from "@/lib/site";

export function generateStaticParams() {
  return GAME_IDS.flatMap((game) => categoriesFor(game).map((c) => ({ game, category: c.slug })));
}

export async function generateMetadata({ params }: PageProps<"/[game]/servers/[category]">): Promise<Metadata> {
  const { game, category } = await params;
  const cat = isGameId(game) ? findCategory(game, category) : undefined;
  if (!isGameId(game) || !cat) return {};
  const ranking = await getRanking(game);
  const count = ranking.servers.filter(cat.match).length;
  return {
    ...pageMetadata({ title: `${cat.title}: live server list`, description: cat.description, path: `/${game}/servers/${cat.slug}` }),
    // Thin lists stay out of search results until they have enough servers.
    ...(count < MIN_INDEXED && !ranking.error ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function CategoryPage({ params }: PageProps<"/[game]/servers/[category]">) {
  const { game, category } = await params;
  if (!isGameId(game)) notFound();
  const cat = findCategory(game, category);
  if (!cat) notFound();
  const g = GAMES[game];
  const path = `/${game}/servers/${cat.slug}`;
  const breadcrumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Overview", item: absoluteUrl("/") },
      { "@type": "ListItem", position: 2, name: `${g.name} servers`, item: absoluteUrl(`/${game}`) },
      { "@type": "ListItem", position: 3, name: cat.title, item: absoluteUrl(path) },
    ],
  };
  return (
    <>
      <JsonLd data={breadcrumbs} />
      <section className="relative overflow-hidden border-b border-border">
        <div className="hero-shards pointer-events-none absolute inset-0" />
        <div className="relative mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <Breadcrumbs items={[{ name: "Overview", href: "/" }, { name: g.name, href: `/${game}` }, { name: cat.label }]} />
          <div className="mt-4 flex items-center gap-3">
            <span className="h-10 w-2 -skew-x-12" style={{ background: g.accent }} />
            <h1 className="text-3xl font-bold sm:text-5xl">{cat.title}</h1>
          </div>
          <p className="mt-2 max-w-3xl text-muted">{cat.description}</p>
        </div>
      </section>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <Suspense fallback={<ListSkeleton rows={12} />}>
          <CategoryList game={game} slug={cat.slug} />
        </Suspense>
      </div>
    </>
  );
}

async function CategoryList({ game, slug }: { game: GameId; slug: string }) {
  await connection();
  const cat = findCategory(game, slug)!;
  const { data, servers, trending } = await getListing(game);
  if (data.error) return <DataError source={GAMES[game].source.name} />;
  const matches = servers.filter(cat.match);
  const others = categoriesFor(game)
    .filter((c) => c.slug !== slug)
    .map((c) => ({ c, n: servers.filter(c.match).length }))
    .filter((x) => x.n >= MIN_INDEXED);
  const players = matches.reduce((sum, s) => sum + s.players, 0);
  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: cat.title,
    numberOfItems: Math.min(matches.length, 50),
    itemListElement: matches.slice(0, 50).map((s, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: s.name,
      url: absoluteUrl(`/${game}/${s.id}`),
    })),
  };
  return (
    <>
      <JsonLd data={itemList} />
      {matches.length === 0 ? (
        <p className="rounded-xl border border-border bg-surface px-5 py-12 text-center text-sm text-muted">
          No {cat.label.toLowerCase()} servers are in the {GAMES[game].name} top {servers.length} right now.{" "}
          <Link href={`/${game}`} className="underline underline-offset-2 hover:text-foreground">See every {GAMES[game].name} server</Link>.
        </p>
      ) : (
        <>
          <p className="mb-5 text-sm text-muted">
            <span className="text-foreground">{formatNumber(matches.length)}</span> servers with{" "}
            <span className="text-foreground">{formatNumber(players)}</span> players online. Only servers in the {GAMES[game].name} top{" "}
            {servers.length} are listed, ranked by players.
          </p>
          <ServerTable servers={matches.map((s, i) => ({ ...s, rank: i + 1 }))} trendingNote={trending ? `average players, last ${trending.window} vs ${trending.versus}` : null} />
        </>
      )}
      {others.length > 0 && (
        <nav aria-label="More lists" className="mt-10">
          <h2 className="text-sm font-semibold">More {GAMES[game].name} lists</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {others.map(({ c, n }) => (
              <li key={c.slug}>
                <Link href={`/${game}/servers/${c.slug}`} className="rounded-md border border-border bg-surface px-3 py-1.5 text-sm text-muted transition hover:border-border-strong hover:text-foreground">
                  {c.title} <span className="text-subtle">({n})</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </>
  );
}
