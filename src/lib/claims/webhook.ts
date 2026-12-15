// Vote webhooks: when a member boosts a claimed server, its owner gets a signed HTTP POST (or a
// Discord message, when the URL is a Discord webhook). The URL is typed in by a stranger, so it
// is checked hard before the server ever calls it.
import "server-only";
import { createHmac } from "node:crypto";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { sql, withTimeout } from "../db";
import { absoluteUrl } from "../site";

function privateV4(ip: string) {
  const [a, b] = ip.split(".").map(Number);
  return (
    a === 0 || a === 10 || a === 127 || a >= 224 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && (b === 168 || b === 0)) ||
    (a === 198 && (b === 18 || b === 19))
  );
}

function privateIp(ip: string): boolean {
  if (isIP(ip) === 4) return privateV4(ip);
  const v = ip.toLowerCase();
  // Loopback, unspecified, IPv4-mapped, unique local, link local, multicast, NAT64.
  return v === "::" || v === "::1" || v.startsWith("::ffff:") || /^f[cd]/.test(v) || /^fe[89ab]/.test(v) || v.startsWith("ff") || v.startsWith("64:ff9b");
}

/** The URL if it is safe to call, otherwise throws. https only, no IP addresses, nothing private. */
export async function assertSafeWebhookUrl(raw: string): Promise<URL> {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    throw new Error("That isn't a valid URL.");
  }
  const host = url.hostname.toLowerCase();
  if (url.protocol !== "https:") throw new Error("The webhook URL must start with https://");
  if (url.username || url.password) throw new Error("The webhook URL can't contain a username or password.");
  if (url.port && url.port !== "443") throw new Error("The webhook URL must use the standard HTTPS port.");
  if (!host.includes(".") || host.startsWith("[") || isIP(host) || /\.(local|localhost|internal|lan|home|corp)$/.test(host)) {
    throw new Error("Use a public web address, not an IP address or a local name.");
  }
  let addresses: { address: string }[];
  try {
    addresses = await Promise.race([
      lookup(host, { all: true }),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout")), 4000)),
    ]);
  } catch {
    throw new Error("We couldn't find that address.");
  }
  if (addresses.length === 0 || addresses.some((a) => privateIp(a.address))) {
    throw new Error("That address points to a private network.");
  }
  return url;
}

const DISCORD_HOOK = /^https:\/\/(?:ptb\.|canary\.)?discord(?:app)?\.com\/api\/webhooks\//i;

export type VoteEvent = {
  event: "vote" | "test";
  game: string;
  serverId: string;
  serverName: string;
  voter: { discordId: string; name: string };
};

/** Sign and POST one event. Returns an error message, or null when the receiver accepted it. */
export async function deliver(urlRaw: string, secret: string, e: VoteEvent): Promise<string | null> {
  try {
    const url = await assertSafeWebhookUrl(urlRaw);
    const link = absoluteUrl(`/${e.game}/${e.serverId}`);
    const discord = DISCORD_HOOK.test(url.toString());
    const payload = discord
      ? {
          username: "GGShard",
          allowed_mentions: { parse: [] },
          embeds: [
            {
              title: e.event === "test" ? "Test vote" : "New vote",
              description: `${e.voter.name} boosted **${e.serverName.slice(0, 100)}** on GGShard.`,
              url: link,
              color: 0xc2410c,
              footer: { text: `Discord ID ${e.voter.discordId}` },
              timestamp: new Date().toISOString(),
            },
          ],
        }
      : {
          event: e.event,
          game: e.game,
          server: { id: e.serverId, name: e.serverName, url: link },
          voter: { discord_id: e.voter.discordId, name: e.voter.name },
          timestamp: new Date().toISOString(),
        };
    const body = JSON.stringify(payload);
    const ts = Math.floor(Date.now() / 1000);
    const res = await fetch(url, {
      method: "POST",
      redirect: "manual",
      signal: AbortSignal.timeout(5000),
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "GGShard-Webhook/1",
        "X-GGShard-Event": e.event,
        "X-GGShard-Timestamp": String(ts),
        // HMAC-SHA256 of "<timestamp>.<body>" with the server's signing secret.
        "X-GGShard-Signature": `sha256=${createHmac("sha256", secret).update(`${ts}.${body}`).digest("hex")}`,
      },
      body,
    });
    return res.status >= 200 && res.status < 300 ? null : `The receiver answered HTTP ${res.status}.`;
  } catch (err) {
    return err instanceof Error ? err.message.slice(0, 160) : "The webhook failed.";
  }
}

/** Tell the owner of a claimed server about a vote. Never throws: a slow receiver can't hurt a boost. */
export async function sendVoteWebhook(game: string, serverId: string, serverName: string, voter: VoteEvent["voter"]) {
  const db = sql();
  if (!db) return;
  try {
    const [hook] = await withTimeout(
      db<{ vote_webhook_url: string; vote_secret: string }[]>`
        select vote_webhook_url, vote_secret from claims.server
        where game = ${game} and ext_id = ${serverId} and vote_webhook_url <> ''`,
    );
    if (!hook) return;
    const error = await deliver(hook.vote_webhook_url, hook.vote_secret, { event: "vote", game, serverId, serverName, voter });
    await withTimeout(
      db`update claims.server set vote_last_error = ${error}, vote_last_sent_at = case when ${error}::text is null then now() else vote_last_sent_at end
         where game = ${game} and ext_id = ${serverId}`,
    );
  } catch (e) {
    // The claims tables may not exist yet, or the database is down. Either way the boost stands.
    console.error("sendVoteWebhook failed", e);
  }
}
