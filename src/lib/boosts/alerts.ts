// Boost alerts: a rich message to each Discord webhook an admin has set up for the game.
import "server-only";
import { sql } from "../db";
import { GAMES } from "../games";
import type { ServerDetail } from "../types";
import { SITE_NAME, absoluteUrl } from "../site";
import { BOOST_WINDOW_DAYS } from "./config";

/** Only real Discord webhook addresses, so the server can't be made to call anything else. */
export const WEBHOOK_URL = /^https:\/\/(?:(?:canary|ptb)\.)?discord(?:app)?\.com\/api\/webhooks\/\d{15,22}\/[\w-]{20,200}$/;

type Hook = { id: string; url: string; show_member: boolean };

/** Server and member names are other people's text: no markdown, links or pings from them. */
export const plain = (s: string, max: number) => s.replace(/[\\`*_~|>[\]()#<:@]/g, "\\$&").slice(0, max);

/** Post to one webhook and note how it went, for the admin page. */
export async function post(hook: { id: string; url: string }, body: object): Promise<boolean> {
  let error: string | null = null;
  try {
    if (!WEBHOOK_URL.test(hook.url)) throw new Error("Not a Discord webhook address");
    const res = await fetch(hook.url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: SITE_NAME, allowed_mentions: { parse: [] }, ...body }),
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) error = res.status === 404 ? "Discord says this webhook no longer exists" : `Discord replied ${res.status}`;
  } catch {
    error = "Couldn't reach Discord";
  }
  const db = sql();
  if (db) {
    await db`update site_admin.webhook set last_error = ${error},
      last_sent_at = case when ${error === null} then now() else last_sent_at end where id = ${hook.id}`;
  }
  return error === null;
}

export async function sendBoostAlert(server: ServerDetail, member: string) {
  const db = sql();
  if (!db) return;
  try {
    const hooks = await db<Hook[]>`
      select id, url, show_member from site_admin.webhook
      where enabled and kind = 'boost' and (game is null or game = ${server.game})`;
    if (hooks.length === 0) return;
    const [total] = await db<{ n: number }[]>`
      select coalesce(sum(amount), 0)::int as n from boosts.boost
      where game = ${server.game} and ext_id = ${server.id}
        and created_at > now() - make_interval(days => ${BOOST_WINDOW_DAYS})`;
    const game = GAMES[server.game];
    const url = absoluteUrl(`/${server.game}/${encodeURIComponent(server.id)}`);
    const players = server.maxPlayers ? `${server.players} / ${server.maxPlayers}` : String(server.players);
    await Promise.all(
      hooks.map((hook) =>
        post(hook, {
          embeds: [
            {
              title: `⚡ ${plain(server.name, 200)} was boosted!`,
              url,
              description: `${hook.show_member ? `**${plain(member, 60)}**` : "A member"} just boosted this server.\n[View it on ${SITE_NAME}](${url})`,
              color: parseInt(game.accent.slice(1), 16),
              fields: [
                { name: "Game", value: game.name, inline: true },
                { name: "Players online", value: players, inline: true },
                { name: `Boosts (${BOOST_WINDOW_DAYS} days)`, value: String(total?.n ?? 0), inline: true },
              ],
              ...(server.icon?.startsWith("https://") && { thumbnail: { url: server.icon } }),
              footer: { text: SITE_NAME },
              timestamp: new Date().toISOString(),
            },
          ],
        }),
      ),
    );
  } catch (e) {
    console.error("sendBoostAlert failed", e);
  }
}

/** A sample message, so an admin can check a webhook lands in the right channel. */
export function sendTestAlert(hook: { id: string; url: string; kind?: string }) {
  const report = hook.kind === "report";
  return post(hook, {
    embeds: [
      {
        title: report ? "🚩 Test report alert" : "⚡ Test boost alert",
        description: `${report ? "Server reports" : "Boost alerts"} from ${SITE_NAME} will appear in this channel.`,
        color: 0x5865f2,
      },
    ],
  });
}
