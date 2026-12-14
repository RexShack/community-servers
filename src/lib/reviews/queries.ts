// Review reads. Both return empty results without a database, so pages still work.
import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { GameId } from "../games";
import { sql, withTimeout } from "../db";
import { REVIEWS_SHOWN } from "./config";
import { AUTH_ENABLED, SUPABASE_KEY, SUPABASE_URL } from "../supabase/env";

export const REVIEWS_TAG = "reviews";

export type ReviewStat = { average: number; count: number };

/**
 * Average rating and review count per server (ext id), for one game. Read through Supabase's REST API
 * (the public `review_stats` function) because plain fetch is safe inside cached page renders.
 */
export async function getReviewStats(game: GameId): Promise<Record<string, ReviewStat>> {
  "use cache";
  cacheTag(REVIEWS_TAG);
  cacheLife({ stale: 30, revalidate: 60, expire: 600 });
  if (!AUTH_ENABLED) return {};
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/review_stats`, {
      method: "POST",
      headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ p_game: game }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
    const rows = (await res.json()) as { ext_id: string; average: number; reviews: number }[];
    return Object.fromEntries(rows.map((r) => [r.ext_id, { average: Number(r.average), count: Number(r.reviews) }]));
  } catch (e) {
    cacheLife("seconds");
    console.error("getReviewStats failed", e);
    return {};
  }
}

export type Review = {
  id: string;
  rating: number;
  body: string;
  createdAt: Date;
  edited: boolean;
  name: string;
  avatar: string | null;
  mine: boolean;
};

export type OwnReview = { rating: number; body: string; hidden: boolean };

export async function getReviews(game: GameId, extId: string, userId: string | null) {
  const db = sql();
  if (!db) return null;
  try {
    const [totals, rows, own] = await withTimeout(
      Promise.all([
        db<{ count: number; average: number | null }[]>`
          select count(*)::int as count, avg(rating)::float8 as average
          from reviews.review where game = ${game} and ext_id = ${extId} and not hidden`,
        db<{ id: string; rating: number; body: string; created_at: Date; edited: boolean; name: string | null; avatar: string | null; mine: boolean }[]>`
          select r.id, r.rating, r.body, r.created_at, r.updated_at > r.created_at as edited,
            coalesce(i.identity_data->'custom_claims'->>'global_name', i.identity_data->>'full_name', i.identity_data->>'name') as name,
            i.identity_data->>'avatar_url' as avatar,
            coalesce(r.user_id = ${userId}::uuid, false) as mine
          from reviews.review r
          left join auth.identities i on i.user_id = r.user_id and i.provider = 'discord'
          where r.game = ${game} and r.ext_id = ${extId} and not r.hidden
          order by r.created_at desc limit ${REVIEWS_SHOWN}`,
        userId
          ? db<OwnReview[]>`
              select rating, body, hidden from reviews.review
              where user_id = ${userId}::uuid and game = ${game} and ext_id = ${extId}`
          : Promise.resolve([] as OwnReview[]),
      ]),
    );
    const reviews: Review[] = rows.map((r) => ({
      id: String(r.id),
      rating: r.rating,
      body: r.body,
      createdAt: r.created_at,
      edited: r.edited,
      name: (r.name || "Member").slice(0, 40),
      avatar: r.avatar?.startsWith("https://") ? r.avatar : null,
      mine: r.mine,
    }));
    return { count: totals[0].count, average: totals[0].average, reviews, own: own[0] ?? null };
  } catch (e) {
    console.error("getReviews failed", e);
    return null;
  }
}

/** The newest visible reviews across every game. More than are shown, as unranked servers are skipped. */
export async function getLatestReviews() {
  const db = sql();
  if (!db) return [];
  try {
    const rows = await withTimeout(
      db<{ id: string; game: GameId; ext_id: string; rating: number; body: string; created_at: Date; name: string | null; avatar: string | null }[]>`
        select r.id, r.game, r.ext_id, r.rating, r.body, r.created_at,
          coalesce(i.identity_data->'custom_claims'->>'global_name', i.identity_data->>'full_name', i.identity_data->>'name') as name,
          i.identity_data->>'avatar_url' as avatar
        from reviews.review r
        left join auth.identities i on i.user_id = r.user_id and i.provider = 'discord'
        where not r.hidden
        order by r.created_at desc limit 50`,
    );
    return rows.map((r) => ({
      id: String(r.id),
      game: r.game,
      extId: r.ext_id,
      rating: r.rating,
      body: r.body,
      createdAt: r.created_at,
      name: (r.name || "Member").slice(0, 40),
      avatar: r.avatar?.startsWith("https://") ? r.avatar : null,
    }));
  } catch (e) {
    console.error("getLatestReviews failed", e);
    return [];
  }
}
