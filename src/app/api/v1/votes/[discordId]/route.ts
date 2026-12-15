// Vote check for server owners: has this Discord user boosted my server? Used to reward voters
// in game. Authenticated with the API key made on the server's manage page:
//   GET /api/v1/votes/<discord id>   Authorization: Bearer gsk_...
import { createHash } from "node:crypto";
import { connection } from "next/server";
import { sql, withTimeout } from "@/lib/db";
import { BOOST_WINDOW_DAYS } from "@/lib/boosts/config";

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function GET(request: Request, ctx: RouteContext<"/api/v1/votes/[discordId]">) {
  await connection();
  const { discordId } = await ctx.params;
  if (!/^\d{15,22}$/.test(discordId)) return json({ error: "Invalid Discord ID." }, 400);
  const key = /^Bearer\s+(gsk_[A-Za-z0-9_-]{20,80})$/.exec(request.headers.get("authorization") ?? "")?.[1];
  if (!key) return json({ error: "Send your API key as 'Authorization: Bearer gsk_…'." }, 401);
  const db = sql();
  if (!db) return json({ error: "Unavailable right now." }, 503);
  try {
    const [server] = await withTimeout(
      db<{ game: string; ext_id: string }[]>`
        select game, ext_id from claims.server where api_key_hash = ${createHash("sha256").update(key).digest("hex")}`,
    );
    if (!server) return json({ error: "Unknown API key." }, 401);
    // Every boost counts as a vote. Members are matched by the Discord identity they signed in with.
    const [row] = await withTimeout(
      db<{ day: number; window: number; last: Date | null }[]>`
        select count(*) filter (where b.created_at > now() - interval '24 hours')::int as day,
               count(*)::int as window, max(b.created_at) as last
        from boosts.boost b
        join auth.identities i on i.user_id = b.user_id and i.provider = 'discord'
        where b.game = ${server.game} and b.ext_id = ${server.ext_id} and i.provider_id = ${discordId}
          and b.created_at > now() - make_interval(days => ${BOOST_WINDOW_DAYS})`,
    );
    return json({
      discord_id: discordId,
      voted: Number(row?.day ?? 0) > 0,
      votes_24h: Number(row?.day ?? 0),
      [`votes_${BOOST_WINDOW_DAYS}d`]: Number(row?.window ?? 0),
      last_vote_at: row?.last ? row.last.toISOString() : null,
    });
  } catch (e) {
    console.error("vote check failed", e);
    return json({ error: "Something went wrong." }, 500);
  }
}
