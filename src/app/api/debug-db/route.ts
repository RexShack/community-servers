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
