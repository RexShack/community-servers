// Whether a signed-in member is in the GGShard Discord server, asked through our Discord bot.
import "server-only";
import type { User } from "@supabase/supabase-js";

/** "unknown" means we couldn't check: the bot isn't set up, or Discord didn't answer. */
export type Membership = "member" | "not_member" | "unknown";

/** The member's Discord user id, from the sign-in identity (which they can't edit). */
export function discordId(user: User): string | null {
  const identity = user.identities?.find((i) => i.provider === "discord");
  const raw = String(identity?.identity_data?.provider_id ?? identity?.identity_data?.sub ?? identity?.id ?? "");
  return /^\d{15,22}$/.test(raw) ? raw : null;
}

export async function getMembership(userId: string): Promise<Membership> {
  const token = process.env.DISCORD_BOT_TOKEN;
  const guild = process.env.DISCORD_GUILD_ID;
  if (!token || !guild) {
    console.error("Discord membership check needs DISCORD_BOT_TOKEN and DISCORD_GUILD_ID");
    return "unknown";
  }
  try {
    const res = await fetch(`https://discord.com/api/v10/guilds/${guild}/members/${userId}`, {
      headers: { Authorization: `Bot ${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (res.ok) return "member";
    const body = (await res.json().catch(() => null)) as { code?: number } | null;
    // 10007 Unknown Member, 10013 Unknown User. Other errors (e.g. a wrong guild id) are our fault.
    if (res.status === 404 && (body?.code === 10007 || body?.code === 10013)) return "not_member";
    console.error("Discord membership check failed", res.status, body?.code);
    return "unknown";
  } catch (e) {
    console.error("Discord membership check failed", e);
    return "unknown";
  }
}
