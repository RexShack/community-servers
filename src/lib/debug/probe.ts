import postgres from "postgres";
import { cacheLife } from "next/cache";
import { sql } from "../db";

export async function cachedShared(n: number) {
  "use cache";
  cacheLife("seconds");
  const r = await sql()!`select ${String(n)}::text as n, now() as t`;
  return String(r[0].t);
}

export async function cachedFresh(n: number) {
  "use cache";
  cacheLife("seconds");
  const url = new URL((process.env.DATABASE_URL || process.env.POSTGRES_URL)!);
  for (const k of [...url.searchParams.keys()]) if (k !== "sslmode") url.searchParams.delete(k);
  const db = postgres(url.toString(), { prepare: false, max: 1 });
  try {
    const r = await db`select ${String(n)}::text as n, now() as t`;
    return String(r[0].t);
  } finally {
    await db.end({ timeout: 1 });
  }
}
