import Link from "next/link";
import type { ServerSummary } from "@/lib/servers";
import { GAMES } from "@/lib/games";
import { langName, langOf } from "@/lib/format";
import { ServerIcon } from "./server-icon";
import { PlayerBar } from "./player-bar";
import { RankBadge } from "./rank-badge";
import { DiscordIcon } from "./discord-icon";
import { BOOST_WINDOW_DAYS } from "@/lib/boosts/config";
import { BoostIcon } from "./boost-button";
import { TrendUp } from "./trending-list";

export const ROW_GRID =
  "grid grid-cols-[2.25rem_minmax(0,1fr)_7rem] sm:grid-cols-[2.75rem_minmax(0,1fr)_9rem] md:grid-cols-[2.75rem_minmax(0,1fr)_7rem_9rem] lg:grid-cols-[2.75rem_minmax(0,1fr)_13rem_7rem_9.5rem] items-center gap-x-3 sm:gap-x-4";

export function TableHeader() {
  return (
    <div className={`${ROW_GRID} border-b border-border px-4 py-2.5 bg-surface-2/60 font-display text-xs font-semibold text-muted`}>
      <span className="text-center">#</span>
      <span>Server</span>
      <span className="hidden lg:block">Tags</span>
      <span className="hidden md:block">Language</span>
      <span className="text-right">Players</span>
    </div>
  );
}

/** Rows get the trending badge only for the top few, so it stays meaningful (all of them when sorted by trend). */
export const TREND_BADGE_PLACES = 10;

export function ServerRow({ server, allTrends = false }: { server: ServerSummary; allTrends?: boolean }) {
  const game = GAMES[server.game];
  const lang = langName(langOf(server.locale));
  return (
    <li className="border-b border-border last:border-b-0">
      {/* The server name is the row's link, stretched over the whole row so the Discord link can sit inside it. */}
      <div className={`${ROW_GRID} row-hover group relative px-4 py-3 transition-colors hover:bg-surface-2`}>
        <span className="flex flex-col items-center">
          <RankBadge rank={server.rank} />
          <RankChange change={server.rankChange} />
        </span>
        <span className="flex min-w-0 items-center gap-3">
          <ServerIcon src={server.icon} name={server.name} size={40} />
          <span className="min-w-0">
            <span className="flex min-w-0 items-center gap-2">
              <Link
                href={`/${server.game}/${server.id}`}
                className="truncate text-sm font-medium text-foreground after:absolute after:inset-0 group-hover:text-white"
              >
                {server.name}
              </Link>
              {server.discord && (
                <a
                  href={server.discord}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  aria-label={`${server.name} Discord`}
                  title="Join their Discord"
                  className="relative z-10 -my-1 hidden shrink-0 p-1 sm:block text-muted transition-colors hover:text-[#8b95f7]"
                >
                  <DiscordIcon className="h-4 w-4" />
                </a>
              )}
              {server.featured && (
                <span className="relative z-10 shrink-0 rounded bg-accent-2/15 px-1.5 py-0.5 text-[11px] font-medium text-accent-2">
                  Featured
                </span>
              )}
              {server.boosts > 0 && (
                <span
                  className="relative z-10 inline-flex shrink-0 items-center gap-0.5 rounded bg-accent/15 px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-accent"
                  title={`${server.boosts} member ${server.boosts === 1 ? "boost" : "boosts"} in the last ${BOOST_WINDOW_DAYS} days`}
                >
                  <BoostIcon className="h-3 w-3" />
                  {server.boosts}
                </span>
              )}
              <RatingBadge reviews={server.reviews} />
              {server.trending && (allTrends || server.trending.place <= TREND_BADGE_PLACES) && (
                <span
                  className="relative z-10 inline-flex shrink-0 items-center gap-0.5 rounded bg-live/15 px-1.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-live"
                  title={`Trending: average players up ${Math.round(server.trending.change * 100)}%`}
                >
                  <TrendUp />+{Math.round(server.trending.change * 100)}%
                </span>
              )}
            </span>
            <span className="mt-0.5 block truncate text-[13px] text-muted">
              {server.description || server.gametype || "Community server"}
            </span>
          </span>
        </span>
        <span className="hidden min-w-0 flex-wrap gap-1 overflow-hidden lg:flex lg:max-h-6">
          {server.tags.slice(0, 3).map((t) => (
            <span key={t} className="truncate rounded border border-border bg-surface-2 px-1.5 py-0.5 text-[11px] text-muted">
              {t}
            </span>
          ))}
        </span>
        <span className="hidden truncate text-[13px] text-muted md:block">{lang || "—"}</span>
        <PlayerBar players={server.players} max={server.maxPlayers} color={game.accent} />
      </div>
    </li>
  );
}

export function MiniServerRow({ server }: { server: ServerSummary }) {
  const game = GAMES[server.game];
  return (
    <li className="border-b border-border last:border-b-0">
      <Link href={`/${server.game}/${server.id}`} className="row-hover group flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-surface-2">
        <span className="w-8 shrink-0 text-center">
          <RankBadge rank={server.rank} />
        </span>
        <ServerIcon src={server.icon} name={server.name} size={32} />
        <span className="min-w-0 flex-1 truncate text-sm font-medium group-hover:text-white">{server.name}</span>
        <RatingBadge reviews={server.reviews} />
        <span className="w-24 shrink-0 sm:w-28">
          <PlayerBar players={server.players} max={server.maxPlayers} color={game.accent} />
        </span>
      </Link>
    </li>
  );
}

/** Average member rating and review count. Nothing for servers without reviews. */
function RatingBadge({ reviews }: { reviews: ServerSummary["reviews"] }) {
  if (!reviews) return null;
  const label = `Rated ${reviews.average.toFixed(1)} out of 5 from ${reviews.count} ${reviews.count === 1 ? "review" : "reviews"}`;
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className="relative z-10 inline-flex shrink-0 items-center gap-0.5 rounded bg-[#fbbf24]/15 px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-[#fbbf24]"
    >
      ★ {reviews.average.toFixed(1)}
      <span className="hidden text-subtle sm:inline">({reviews.count})</span>
    </span>
  );
}

/** Small ▲/▼ under the rank: movement since yesterday. */
export function RankChange({ change }: { change: number | null | undefined }) {
  if (change === undefined || change === 0) return null;
  if (change === null) {
    return <span className="mt-0.5 text-[9px] font-medium uppercase tracking-wide text-accent" title="New in the ranking since yesterday">New</span>;
  }
  const up = change > 0;
  return (
    <span
      className={`mt-0.5 font-mono text-[10px] leading-none tabular-nums ${up ? "text-live" : "text-[#f87171]"}`}
      title={`${up ? "Up" : "Down"} ${Math.abs(change)} since yesterday`}
    >
      {up ? "▲" : "▼"}
      {Math.abs(change)}
    </span>
  );
}
