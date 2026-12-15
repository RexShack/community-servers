// Reads for the stats history. Every function returns null (or an empty result) when there's no
// database or not enough history yet, so pages can simply leave the section out.
import { cacheLife, cacheTag } from "next/cache";
import type { GameId } from "../games";
import { sql, withTimeout } from "../db";

export const STATS_TAG = "stats";

function cacheStats() {
  cacheTag(STATS_TAG);
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
}

export type Point = { t: string; v: number | null };

export type ServerStats = {
  trackedSince: string;
  /** Raw 15-minute samples for the last 24 hours. null = offline. */
  day: Point[];
  /** Hourly averages for the last 7 days. */
  week: Point[];
  /** Daily averages for the last 30 days. */
  month: Point[];
  summary: {
    peak7d: number | null;
    peakAt: string | null;
    avg7d: number | null;
    uptime7d: number | null;
    /** null when it wasn't ranked then, or history doesn't go back that far. */
    rankDayAgo: number | null;
    rankWeekAgo: number | null;
    bestRank30d: number | null;
  };
  /** Average players by UTC hour of day over the last 14 days: 24 entries, null where unseen. */
  byHour: (number | null)[];
};

const num = (v: unknown) => (v === null || v === undefined ? null : Number(v));
const iso = (v: unknown) => (v instanceof Date ? v.toISOString() : String(v));

export async function getServerStats(game: GameId, extId: string): Promise<ServerStats | null> {
  "use cache";
  cacheStats();
  const db = sql();
  if (!db) return null;
  try {
    return await withTimeout(
      (async () => {
        const [server] = await db<{ id: number; first_seen: Date }[]>`
          select id, first_seen from stats.server where game = ${game} and ext_id = ${extId}`;
        if (!server) return null;
        const id = server.id;

        const [day, week, month, summary, rankAgo, byHour] = await Promise.all([
          db`select taken_at as t, players as v from stats.sample
             where server_id = ${id} and taken_at > now() - interval '24 hours' order by taken_at`,
          db`select hour as t, avg_players as v from stats.hourly
             where server_id = ${id} and hour > now() - interval '7 days' order by hour`,
          db`select day as t, avg_players as v from stats.daily
             where server_id = ${id} and day > (now() - interval '30 days')::date order by day`,
          db`select max(peak_players) as peak,
               sum(avg_players * online) / nullif(sum(online) filter (where avg_players is not null), 0) as avg,
               sum(online)::float / nullif(sum(samples), 0) as uptime,
               (select hour from stats.hourly h2 where h2.server_id = ${id} and h2.hour > now() - interval '7 days'
                  order by peak_players desc nulls last, hour desc limit 1) as peak_at
             from stats.hourly where server_id = ${id} and hour > now() - interval '7 days'`,
          db`select
               (select rank from stats.sample where server_id = ${id}
                  and taken_at <= now() - interval '24 hours' order by taken_at desc limit 1) as day_ago,
               (select rank from stats.sample where server_id = ${id}
                  and taken_at <= now() - interval '7 days' order by taken_at desc limit 1) as week_ago,
               (select min(best_rank) from stats.daily where server_id = ${id}
                  and day > (now() - interval '30 days')::date) as best`,
          db`select extract(hour from hour)::int as h, avg(avg_players) as v from stats.hourly
             where server_id = ${id} and hour > now() - interval '14 days' and avg_players is not null
             group by 1`,
        ]);

        const hours: (number | null)[] = Array.from({ length: 24 }, () => null);
        for (const r of byHour) hours[Number(r.h)] = num(r.v);
        const s = summary[0] ?? {};
        const r = rankAgo[0] ?? {};

        return {
          trackedSince: iso(server.first_seen),
          day: day.map((p) => ({ t: iso(p.t), v: num(p.v) })),
          week: week.map((p) => ({ t: iso(p.t), v: num(p.v) })),
          month: month.map((p) => ({ t: iso(p.t), v: num(p.v) })),
          summary: {
            peak7d: num(s.peak),
            peakAt: s.peak_at ? iso(s.peak_at) : null,
            avg7d: num(s.avg),
            uptime7d: num(s.uptime),
            rankDayAgo: num(r.day_ago),
            rankWeekAgo: num(r.week_ago),
            bestRank30d: num(r.best),
          },
          byHour: hours,
        };
      })(),
    );
  } catch (e) {
    // Don't keep a failure around.
    cacheLife("seconds");
    console.error("getServerStats failed", e);
    return null;
  }
}

/**
 * Each server's rank about 24 hours ago, by server id. Servers missing from the map weren't in the
 * top list then. Returns null until there are 24 hours of history.
 */
export async function getRanksDayAgo(game: GameId): Promise<Record<string, number> | null> {
  "use cache";
  cacheStats();
  const db = sql();
  if (!db) return null;
  try {
    return await withTimeout(
      (async () => {
        const [past] = await db<{ taken_at: Date }[]>`
          select taken_at from stats.snapshot
          where game = ${game} and taken_at between now() - interval '26 hours' and now() - interval '24 hours'
          order by taken_at desc limit 1`;
        if (!past) return null;
        const rows = await db<{ ext_id: string; rank: number }[]>`
          select s.ext_id, a.rank from stats.sample a join stats.server s on s.id = a.server_id
          where s.game = ${game} and a.taken_at = ${past.taken_at} and a.rank is not null`;
        return Object.fromEntries(rows.map((r) => [r.ext_id, Number(r.rank)]));
      })(),
    );
  } catch (e) {
    // Don't keep a failure around.
    cacheLife("seconds");
    console.error("getRanksDayAgo failed", e);
    return null;
  }
}

export type Trending = { id: string; avgNow: number; avgBefore: number; change: number };

export type TrendingResult = {
  /** "24 hours" */
  window: string;
  /** What the window is compared with, e.g. "the 24 hours before". */
  versus: string;
  /** Fastest growing first. */
  servers: Trending[];
};

const TREND_HOURS = 24;

/**
 * Servers whose average players over the last 24 hours grew the most against the 24 hours before.
 * Whole days on both sides, so the time of day doesn't skew it. null until there are two days of
 * history.
 */
export async function getTrending(game: GameId, limit = 50): Promise<TrendingResult | null> {
  "use cache";
  cacheStats();
  const db = sql();
  if (!db) return null;
  try {
    return await withTimeout(
      (async () => {
        const w = TREND_HOURS;
        const [span] = await db<{ hours: number }[]>`
          select extract(epoch from now() - min(taken_at)) / 3600 as hours from stats.snapshot where game = ${game}`;
        if (Number(span?.hours ?? 0) < 2 * w) return null;
        // hourly rows are stamped with the start of the hour; only complete hours count. A server
        // needs half of each window on record, so one seen for an hour or two can't top the list.
        const rows = await db<{ ext_id: string; cur: number; prev: number }[]>`
          with h as (
            select h.server_id, h.hour, coalesce(h.avg_players, 0) as v from stats.hourly h
            join stats.server s on s.id = h.server_id
            where s.game = ${game}
              and h.hour >= date_trunc('hour', now()) - make_interval(hours => ${2 * w})
              and h.hour < date_trunc('hour', now())
          ), cur as (
            select server_id, avg(v) as v from h
            where hour >= date_trunc('hour', now()) - make_interval(hours => ${w})
            group by 1 having count(*) >= ${w / 2}
          ), prev as (
            select server_id, avg(v) as v from h
            where hour < date_trunc('hour', now()) - make_interval(hours => ${w})
            group by 1 having count(*) >= ${w / 2}
          )
          select s.ext_id, cur.v as cur, prev.v as prev
          from cur join prev using (server_id) join stats.server s on s.id = cur.server_id
          where prev.v >= 3 and cur.v >= prev.v * 1.15 and cur.v - prev.v >= 3
          order by (cur.v - prev.v) / greatest(prev.v, 10) desc
          limit ${limit}`;
        return {
          window: `${w} hours`,
          versus: `the ${w} hours before`,
          servers: rows.map((r) => ({
            id: r.ext_id,
            avgNow: Number(r.cur),
            avgBefore: Number(r.prev),
            change: (Number(r.cur) - Number(r.prev)) / Number(r.prev),
          })),
        };
      })(),
    );
  } catch (e) {
    // Don't keep a failure around.
    cacheLife("seconds");
    console.error("getTrending failed", e);
    return null;
  }
}

/** Total players in a game, averaged per hour, for the last 7 days. */
export async function getGameHistory(game: GameId): Promise<Point[] | null> {
  "use cache";
  cacheStats();
  const db = sql();
  if (!db) return null;
  try {
    return await withTimeout(
      (async () => {
        const rows = await db`
          select date_trunc('hour', taken_at) as t, avg(players) as v from stats.snapshot
          where game = ${game} and taken_at > now() - interval '7 days' group by 1 order by 1`;
        return rows.length >= 2 ? rows.map((p) => ({ t: iso(p.t), v: num(p.v) })) : null;
      })(),
    );
  } catch (e) {
    // Don't keep a failure around.
    cacheLife("seconds");
    console.error("getGameHistory failed", e);
    return null;
  }
}

/** How long a server counts as new. */
const NEW_DAYS = 7;

/**
 * Servers that first entered the ranking within the last week and are still listed. null until
 * the history is older than that, because before then every server would look new.
 */
export async function getNewServerIds(game: GameId): Promise<string[] | null> {
  "use cache";
  cacheStats();
  const db = sql();
  if (!db) return null;
  try {
    return await withTimeout(
      (async () => {
        const [span] = await db<{ days: number | null }[]>`
          select extract(epoch from now() - min(first_seen)) / 86400 as days from stats.server where game = ${game}`;
        if (Number(span?.days ?? 0) < NEW_DAYS + 1) return null;
        const rows = await db<{ ext_id: string }[]>`
          select ext_id from stats.server
          where game = ${game} and first_seen > now() - make_interval(days => ${NEW_DAYS})
            and last_ranked > now() - interval '1 hour'`;
        return rows.map((r) => r.ext_id);
      })(),
    );
  } catch (e) {
    cacheLife("seconds");
    console.error("getNewServerIds failed", e);
    return null;
  }
}
