// The snapshot job: every 15 minutes, record players and rank for each tracked server, then roll
// the samples up into hourly and daily tables. Run by the "snapshot" schedule in vercel.json.
//
// Tracked servers = every server that has been in a game's top TOP_N in the last 7 days. Each run
// stores one sample per tracked server: its players if it's in the public list, or null when it
// isn't (offline), which is what uptime is computed from.
import { GAME_IDS, type GameId } from "../games";
import { getSnapshot } from "../servers";
import { sql } from "../db";

const SLOT_MINUTES = 15;
const TRACK_DAYS = 7;

export type CollectResult = {
  slot: string;
  games: Partial<Record<GameId, { tracked: number; ranked: number } | { skipped: string }>>;
  pruned: boolean;
};

/** The start of the current 15-minute slot, so a repeated or late run can't double-count. */
export function currentSlot(now = new Date()) {
  const ms = SLOT_MINUTES * 60_000;
  return new Date(Math.floor(now.getTime() / ms) * ms);
}

export async function collectSnapshot(now = new Date(), fetchSnapshot = getSnapshot): Promise<CollectResult> {
  const db = sql();
  if (!db) throw new Error("No database configured (POSTGRES_URL is not set)");
  const slot = currentSlot(now);
  const result: CollectResult = { slot: slot.toISOString(), games: {}, pruned: false };

  const snapshots = await Promise.all(GAME_IDS.map(async (game) => [game, await fetchSnapshot(game)] as const));

  for (const [game, snap] of snapshots) {
    if (snap.ranking.error || snap.online.size === 0) {
      result.games[game] = { skipped: snap.ranking.error ?? "Empty server list" };
      continue;
    }
    const ranked = snap.ranking.servers;
    const done = await db.begin(async (tx) => {
      const claimed = await tx`
        insert into stats.snapshot (game, taken_at, servers, players)
        values (${game}, ${slot}, ${snap.ranking.totals.servers}, ${snap.ranking.totals.players})
        on conflict do nothing
        returning 1`;
      if (claimed.length === 0) return null;

      const rankedRows = tx.json(ranked.map((s) => ({ ext_id: s.id, name: s.name })));
      await tx`
        insert into stats.server (game, ext_id, name)
        select ${game}, x.ext_id, x.name from jsonb_to_recordset(${rankedRows}) as x(ext_id text, name text)
        on conflict (game, ext_id) do update set name = excluded.name, last_ranked = now()`;

      const tracked = await tx<{ id: number; ext_id: string }[]>`
        select id, ext_id from stats.server
        where game = ${game} and last_ranked > now() - make_interval(days => ${TRACK_DAYS})`;

      const rankOf = new Map(ranked.map((s) => [s.id, s.rank]));
      const clamp = (n: number) => Math.min(32767, Math.max(0, Math.round(n)));
      const samples = tx.json(
        tracked.map((t) => {
          const live = snap.online.get(t.ext_id);
          return {
            server_id: t.id,
            players: live ? clamp(live.players) : null,
            max_players: live ? clamp(live.maxPlayers) : null,
            rank: rankOf.get(t.ext_id) ?? null,
          };
        }),
      );
      await tx`
        insert into stats.sample (server_id, taken_at, players, max_players, rank)
        select x.server_id, ${slot}, x.players, x.max_players, x.rank
        from jsonb_to_recordset(${samples}) as x(server_id int, players smallint, max_players smallint, rank smallint)
        on conflict do nothing`;
      return { tracked: tracked.length, ranked: ranked.length };
    });
    result.games[game] = done ?? { skipped: "Already collected for this slot" };
  }

  await rollUp(slot);
  // Once an hour is plenty for housekeeping.
  if (slot.getUTCMinutes() < SLOT_MINUTES) {
    await prune();
    result.pruned = true;
  }
  return result;
}

/** Recompute the hourly rows for this hour and the last, and the daily rows for today and yesterday. */
async function rollUp(slot: Date) {
  const db = sql()!;
  await db`
    insert into stats.hourly (server_id, hour, samples, online, avg_players, peak_players, best_rank)
    select server_id, date_trunc('hour', taken_at), count(*), count(players), avg(players), max(players), min(rank)
    from stats.sample
    where taken_at >= date_trunc('hour', ${slot}::timestamptz) - interval '1 hour'
    group by 1, 2
    on conflict (server_id, hour) do update set
      samples = excluded.samples, online = excluded.online, avg_players = excluded.avg_players,
      peak_players = excluded.peak_players, best_rank = excluded.best_rank`;
  await db`
    insert into stats.daily (server_id, day, samples, online, avg_players, peak_players, best_rank)
    select server_id, (hour at time zone 'UTC')::date, sum(samples), sum(online),
      sum(avg_players * online) / nullif(sum(online) filter (where avg_players is not null), 0),
      max(peak_players), min(best_rank)
    from stats.hourly
    where hour >= date_trunc('day', ${slot}::timestamptz) - interval '1 day'
    group by 1, 2
    on conflict (server_id, day) do update set
      samples = excluded.samples, online = excluded.online, avg_players = excluded.avg_players,
      peak_players = excluded.peak_players, best_rank = excluded.best_rank`;
}

/** Keep raw samples 8 days and hourly rows 35 days. Daily rows and game totals stay. */
async function prune() {
  const db = sql()!;
  await db`delete from stats.sample where taken_at < now() - interval '8 days'`;
  await db`delete from stats.hourly where hour < now() - interval '35 days'`;
  await db`delete from stats.snapshot where taken_at < now() - interval '400 days'`;
}
