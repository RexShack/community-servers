import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { DataError, ListSkeleton } from "@/components/data-error";
import { MAX_PAGE, PAGE_SIZE, Pagination, pagePath } from "@/components/pagination";
import { ServerRow, TableHeader } from "@/components/server-row";
import { GAME_IDS, GAMES, isGameId, type GameId } from "@/lib/games";
import { getListing } from "@/lib/listing";
import { pageMetadata } from "@/lib/site";

export function generateStaticParams() {
  return GAME_IDS.flatMap((game) => Array.from({ length: MAX_PAGE - 1 }, (_, i) => ({ game, page: String(i + 2) })));
}

/** Pages 2 to MAX_PAGE, or null. Page 1 is /<game>. */
function pageNumber(value: string) {
  const n = Number(value);
  return String(n) === value && Number.isInteger(n) && n >= 2 && n <= MAX_PAGE ? n : null;
}

export async function generateMetadata({ params }: PageProps<"/[game]/page/[page]">): Promise<Metadata> {
  const { game, page } = await params;
  const n = pageNumber(page);
  if (!isGameId(game) || !n) return {};
  const g = GAMES[game];
  const range = `${(n - 1) * PAGE_SIZE + 1} to ${n * PAGE_SIZE}`;
  return pageMetadata({
    title: `${g.name} server list, page ${n}`,
    description: `${g.name} (${g.title}) community servers ranked ${range} by players online, with player counts, tags and languages.`,
    path: pagePath(game, n),
  });
}

export default async function RankingPage({ params }: PageProps<"/[game]/page/[page]">) {
  const { game, page } = await params;
  const n = pageNumber(page);
  if (!isGameId(game) || !n) notFound();
  const g = GAMES[game];
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <Breadcrumbs
        items={[{ name: "Overview", href: "/" }, { name: g.name, href: `/${game}` }, { name: `Page ${n}` }]}
      />
      <h1 className="mt-4 text-3xl font-bold sm:text-4xl">{g.name} server list, page {n}</h1>
      <p className="mb-6 mt-2 text-muted">{g.title} community servers, ranked by players online.</p>
      <Suspense fallback={<ListSkeleton rows={12} />}>
        <RankingRows game={game} page={n} />
      </Suspense>
    </div>
  );
}

async function RankingRows({ game, page }: { game: GameId; page: number }) {
  await connection();
  const { data, servers } = await getListing(game);
  if (data.error) return <DataError source={GAMES[game].source.name} />;
  const rows = servers.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  if (!rows.length) notFound();
  return (
    <>
      <div className="overflow-hidden rounded-xl border border-border bg-surface">
        <TableHeader />
        <ol>
          {rows.map((s) => (
            <ServerRow key={s.id} server={s} />
          ))}
        </ol>
      </div>
      <Pagination game={game} current={page} total={servers.length} />
    </>
  );
}
