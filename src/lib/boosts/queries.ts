// Boost totals and a member's daily allowance. Reads return empty results without a database.
import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { GameId } from "../games";
import { sql, withTimeout } from "../db";
import { BOOST_WINDOW_DAYS, FREE_BOOSTS_PER_DAY } from "./config";
import { AUTH_ENABLED, SUPABASE_KEY, SUPABASE_URL } from "../supabase/env";

export const BOOSTS_TAG = "boosts";

/**
 * Boosts per server (ext id) in the last BOOST_WINDOW_DAYS days, for one game. Read through
 * Supabase's REST API (the public `boost_counts` function) rather than the Postgres pool, because
 * plain fetch is safe inside cached page renders.
 */
export async function getBoostCounts(game: GameId): Promise<Record<string, number>> {
  "use cache";
  cacheTag(BOOSTS_TAG);
  cacheLife({ stale: 30, revalidate: 60, expire: 600 });
  if (!AUTH_ENABLED) return {};
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/boost_counts`, {
      method: "POST",
      headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ p_game: game, p_days: BOOST_WINDOW_DAYS }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
    const rows = (await res.json()) as { ext_id: string; boosts: number }[];
    return Object.fromEntries(rows.map((r) => [r.ext_id, Number(r.boosts)]));
  } catch (e) {
    cacheLife("seconds");
    console.error("getBoostCounts failed", e);
    return {};
  }
}

/** Put the site's boost totals on a list of servers. */
export async function withBoosts<T extends { id: string; boosts: number }>(game: GameId, servers: T[]): Promise<T[]> {
  const counts = await getBoostCounts(game);
  return servers.map((s) => ({ ...s, boosts: counts[s.id] ?? 0 }));
}

/** A member's free boosts used today, and how many of them went to this server. Uncached. */
export async function getMemberBoostDay(userId: string, game: GameId, extId: string) {
  const db = sql();
  if (!db) return { left: 0, onThisServer: 0 };
  try {
    const [row] = await withTimeout(
      db<{ used: number; here: number }[]>`
        select count(*)::int as used,
               count(*) filter (where game = ${game} and ext_id = ${extId})::int as here
        from boosts.boost
        where user_id = ${userId} and kind = 'free' and day = (now() at time zone 'utc')::date`,
    );
    return { left: Math.max(0, FREE_BOOSTS_PER_DAY - Number(row?.used ?? 0)), onThisServer: Number(row?.here ?? 0) };
  } catch (e) {
    console.error("getMemberBoostDay failed", e);
    return { left: 0, onThisServer: 0 };
  }
}
