// A game's ranking with everything the list pages show on each row: movement since yesterday,
// member boosts, trending growth, ratings and the "new" flag.
import "server-only";
import { getRanking } from "./servers";
import type { GameId } from "./games";
import type { GameRanking, ServerSummary } from "./types";
import { getNewServerIds, getRanksDayAgo, getTrending, type TrendingResult } from "./stats/queries";
import { getBoostCounts } from "./boosts/queries";
import { getReviewStats } from "./reviews/queries";

export type Listing = { data: GameRanking; servers: ServerSummary[]; trending: TrendingResult | null };

/** Reads the database, so call `await connection()` first. */
export async function getListing(game: GameId): Promise<Listing> {
  const [data, before, boosts, trending, reviews, fresh] = await Promise.all([
    getRanking(game),
    getRanksDayAgo(game),
    getBoostCounts(game),
    getTrending(game),
    getReviewStats(game),
    getNewServerIds(game),
  ]);
  // Movement since yesterday, when there's a day of history to compare with.
  const ranked = before
    ? data.servers.map((s) => ({ ...s, rankChange: before[s.id] ? before[s.id] - s.rank : null }))
    : data.servers;
  const trend = new Map((trending?.servers ?? []).map((t, i) => [t.id, { change: t.change, place: i + 1 }] as const));
  const isNew = new Set(fresh ?? []);
  const servers = ranked.map((s) => ({
    ...s,
    boosts: boosts[s.id] ?? 0,
    trending: trend.get(s.id),
    reviews: reviews[s.id],
    isNew: isNew.has(s.id) || undefined,
  }));
  return { data, servers, trending };
}
