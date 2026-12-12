import { connection } from "next/server";
import { sql } from "@/lib/db";
import { getServerStats } from "@/lib/stats/queries";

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
  t = Date.now();
  const s = await getServerStats("redm", "ae5mpk");
  out.cached = { ok: !!s, ms: Date.now() - t };
  return Response.json(out);
}
