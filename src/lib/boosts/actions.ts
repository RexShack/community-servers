"use server";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { updateTag } from "next/cache";
import { after } from "next/server";
import { isGameId } from "../games";
import { getServer } from "../servers";
import { sql, withTimeout } from "../db";
import { getMember, memberProfile } from "../supabase/server";
import { sendBoostAlert } from "./alerts";
import { sendVoteWebhook } from "../claims/webhook";
import { BOOSTS_TAG } from "./queries";
import { discordId, getMembership } from "./membership";
import { FREE_BOOSTS_PER_DAY, IP_BOOSTS_PER_DAY, MIN_DISCORD_ACCOUNT_AGE_DAYS } from "./config";

export type BoostResult =
  | { ok: true; left: number }
  | { ok: false; error: string; left?: number; signIn?: boolean; joinDiscord?: boolean };

/** When a Discord account was made, from its snowflake id. */
function discordCreatedAt(id: string): Date {
  return new Date(Number((BigInt(id) >> BigInt(22)) + BigInt(1420070400000)));
}

/** Salted hash of the caller's IP, so the per-network cap works without storing addresses. */
async function ipHash(): Promise<string | null> {
  const h = await headers();
  const ip = h.get("x-real-ip") || h.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (!ip) return null;
  const salt = process.env.BOOST_IP_SALT || process.env.SUPABASE_JWT_SECRET || "community-servers";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}

/** Spend one of today's free boosts on a server. */
export async function boostServer(game: string, id: string): Promise<BoostResult> {
  const user = await getMember();
  if (!user) return { ok: false, error: "Sign in to boost servers.", signIn: true };

  if (!isGameId(game) || typeof id !== "string" || id.length === 0 || id.length > 120) {
    return { ok: false, error: "Unknown server." };
  }

  // Boosting needs a Discord sign-in, an account that isn't brand new, and membership of our server.
  const discord = discordId(user);
  if (!discord) return { ok: false, error: "Sign in with Discord to boost.", signIn: true };
  const ageDays = (Date.now() - discordCreatedAt(discord).getTime()) / 86_400_000;
  if (ageDays < MIN_DISCORD_ACCOUNT_AGE_DAYS) {
    return { ok: false, error: `Your Discord account needs to be at least ${MIN_DISCORD_ACCOUNT_AGE_DAYS} days old to boost.` };
  }
  const membership = await getMembership(discord);
  if (membership === "not_member") {
    return { ok: false, error: "Join our Discord server to boost.", joinDiscord: true };
  }
  if (membership === "unknown") {
    return { ok: false, error: "We couldn't check your Discord membership. Try again in a minute." };
  }

  // Members an admin has banned can't boost. If we can't check, don't allow it.
  const banDb = sql();
  if (!banDb) return { ok: false, error: "Boosting is unavailable right now." };
  try {
    const [ban] = await withTimeout(banDb`select 1 from site_admin.ban where discord_id = ${discord}`);
    if (ban) return { ok: false, error: "Your account can't boost servers." };
  } catch (e) {
    console.error("ban check failed", e);
    return { ok: false, error: "Something went wrong. Try again." };
  }

  // Only real, listed servers can be boosted.
  const server = await getServer(game, id);
  if (!server) return { ok: false, error: "That server isn't online right now, so it can't be boosted." };

  const db = sql();
  if (!db) return { ok: false, error: "Boosting is unavailable right now." };
  try {
    const [row] = await withTimeout(
      db<{ status: string; left_today: number }[]>`
        select * from boosts.give_free(${user.id}::uuid, ${game}, ${server.id}, ${await ipHash()},
          ${FREE_BOOSTS_PER_DAY}, ${IP_BOOSTS_PER_DAY})`,
    );
    const left = Number(row?.left_today ?? 0);
    switch (row?.status) {
      case "ok":
        updateTag(BOOSTS_TAG);
        // Sent after the reply, so Discord can never slow down or fail a boost.
        after(() => sendBoostAlert(server, memberProfile(user).name));
        // The server's owner can get the vote too, to reward the player in game.
        after(() => sendVoteWebhook(game, server.id, server.name, { discordId: discord, name: memberProfile(user).name }));
        return { ok: true, left };
      case "limit":
        return { ok: false, error: "You've used all your boosts for today. They reset at midnight UTC.", left: 0 };
      case "ip_limit":
        return { ok: false, error: "Too many boosts from your network today. Try again tomorrow.", left };
      default:
        return { ok: false, error: "Something went wrong. Try again." };
    }
  } catch (e) {
    console.error("boostServer failed", e);
    return { ok: false, error: "Something went wrong. Try again." };
  }
}
