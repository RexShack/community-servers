import { connection } from "next/server";
import { sql } from "@/lib/db";
import { getServerStats } from "@/lib/stats/queries";
import { cachedFresh, cachedShared } from "@/lib/debug/probe";

export async function GET() {
  await connection();
  const out: Record<string, unknown> = { env: !!process.env.POSTGRES_URL };
  const db = sql();
  let t = Date.now();
  try {
    const r = await Promise.race([
      db!`select count(*) from stats.server`,
      new Promise((_, j) => setTimeout(() => j(new Error("8s")), 8000)),
    ]);
    out.direct = { ok: r, ms: Date.now() - t };
  } catch (e) {
    out.direct = { err: String(e), ms: Date.now() - t };
  }
  for (const [k, q] of [
    ["show", () => db!`select current_user, current_setting('statement_timeout') st`],
    ["tx", () => db!.begin((tx) => tx`select count(*) from stats.server`)],
    ["simple", () => db!`select 1 as one`],
    ["six", () => Promise.race([new Promise((_, j) => setTimeout(() => j(new Error("8s")), 8000)), (async () => {
      const id = 1;
      const r = await Promise.all([
        db!`select taken_at as t, players as v from stats.sample where server_id = ${id} and taken_at > now() - interval '24 hours' order by taken_at`,
        db!`select hour as t, avg_players as v, best_rank from stats.hourly where server_id = ${id} and hour > now() - interval '7 days' order by hour`,
        db!`select day as t, avg_players as v, best_rank from stats.daily where server_id = ${id} and day > (now() - interval '30 days')::date order by day`,
        db!`select max(peak_players) as peak from stats.hourly where server_id = ${id}`,
        db!`select (select rank from stats.sample where server_id = ${id} order by taken_at desc limit 1) as now`,
        db!`select extract(hour from hour)::int as h, avg(avg_players) as v from stats.hourly where server_id = ${id} group by 1`,
      ]);
      return r.map((x) => x.length);
    })()])],
    ["cachedFresh", () => Promise.race([cachedFresh(Date.now()), new Promise((_, j) => setTimeout(() => j(new Error("8s")), 8000))])],
    ["cachedShared", () => Promise.race([cachedShared(Date.now()), new Promise((_, j) => setTimeout(() => j(new Error("8s")), 8000))])],
  ] as const) {
    t = Date.now();
    try {
      out[k] = { ok: await q(), ms: Date.now() - t };
    } catch (e) {
      out[k] = { err: String(e), ms: Date.now() - t };
    }
  }
  t = Date.now();
  const s = await getServerStats("redm", "ae5mpk");
  out.cached = { ok: !!s, ms: Date.now() - t };
  return Response.json(out);
}
