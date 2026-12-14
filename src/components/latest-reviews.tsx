/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { connection } from "next/server";
import { GAMES, GAME_IDS } from "@/lib/games";
import { getLatestReviews } from "@/lib/reviews/queries";
import { getAllRankings } from "@/lib/servers";
import { LocalTime } from "./local-time";
import { ServerIcon } from "./server-icon";
import { Stars } from "./stars";

const SHOWN = 6;

/** The newest member reviews across both games, for the home page. Left out until there are some. */
export async function LatestReviews() {
  // Reviews are read per request, never while prerendering at build time.
  await connection();
  const [latest, rankings] = await Promise.all([getLatestReviews(), getAllRankings()]);
  const servers = new Map(GAME_IDS.flatMap((g) => rankings[g].servers.map((s) => [`${g}/${s.id}`, s] as const)));
  // Only servers that are ranked right now: their page works, and hidden servers never show.
  const shown = latest
    .flatMap((r) => {
      const server = servers.get(`${r.game}/${r.extId}`);
      return server ? [{ ...r, server }] : [];
    })
    .slice(0, SHOWN);
  if (shown.length === 0) return null;
  return (
    <section className="mx-auto max-w-6xl px-4 pt-12 sm:px-6">
      <h2 className="text-2xl font-bold">Latest reviews</h2>
      <p className="mt-1 text-sm text-muted">What members are saying about the servers they play on.</p>
      <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((r) => (
          <li
            key={r.id}
            className="panel-edge row-hover relative flex min-w-0 flex-col gap-3 overflow-hidden rounded-xl border border-border bg-surface p-4 transition-colors hover:bg-surface-2"
            style={{ "--edge": GAMES[r.game].accent } as React.CSSProperties}
          >
            <div className="flex items-center gap-3">
              <ServerIcon src={r.server.icon} name={r.server.name} size={36} />
              <div className="min-w-0">
                {/* Stretched over the card, so the whole card is the link. */}
                <Link href={`/${r.game}/${r.extId}#reviews`} className="block truncate text-sm font-medium after:absolute after:inset-0">
                  {r.server.name}
                </Link>
                <p className="flex items-center gap-2 text-xs text-subtle">
                  <Stars rating={r.rating} className="text-xs" />
                  {GAMES[r.game].name}
                </p>
              </div>
            </div>
            <p className="line-clamp-3 break-words text-sm text-muted">{r.body}</p>
            <div className="mt-auto flex items-center gap-2 text-xs text-subtle">
              {r.avatar ? (
                <img src={r.avatar} alt="" width={20} height={20} className="h-5 w-5 rounded-full" referrerPolicy="no-referrer" loading="lazy" />
              ) : (
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-surface-3 text-[10px]">{r.name[0]?.toUpperCase()}</span>
              )}
              <span className="truncate">{r.name}</span>
              <span className="ml-auto shrink-0">
                <LocalTime iso={r.createdAt.toISOString()} />
              </span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
