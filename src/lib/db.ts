// Postgres for the stats history (Supabase, connected through the Vercel Marketplace).
// Everything that reads it must cope with `sql()` returning null: the site works without a database.
import postgres from "postgres";

type Sql = ReturnType<typeof postgres>;

let client: Sql | null | undefined;

/** Connection string from the Supabase integration (pooled), or DATABASE_URL if set. */
function connectionString() {
  const raw = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!raw) return null;
  try {
    // The integration adds non-standard query params (such as `supa`) that Postgres rejects as
    // unknown startup parameters. Keep only the ones the driver understands.
    const url = new URL(raw);
    for (const key of [...url.searchParams.keys()]) {
      if (key !== "sslmode") url.searchParams.delete(key);
    }
    return url.toString();
  } catch {
    return null;
  }
}

export function sql(): Sql | null {
  if (client !== undefined) return client;
  const url = connectionString();
  client = url
    ? postgres(url, {
        // Supabase's pooler runs in transaction mode, which doesn't support prepared statements.
        prepare: false,
        // Supavisor (transaction mode) can hand pipelined queries on one client connection to
        // different backends, and replies then never arrive. One query per connection at a time.
        max_pipeline: 1,
        max: 5,
        idle_timeout: 20,
        connect_timeout: 5,
        connection: { TimeZone: "UTC", application_name: "community-servers" },
      })
    : null;
  return client;
}

/** Rejects if `p` takes longer than `ms`, so a slow database can never hold up a page. */
export function withTimeout<T>(p: Promise<T>, ms = 6000): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  return Promise.race([
    p,
    new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error(`Database query timed out after ${ms} ms`)), ms);
    }),
  ]).finally(() => clearTimeout(timer));
}
