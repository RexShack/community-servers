"use server";

// Every exported function here is a public endpoint: each one must check who is calling.
import { after } from "next/server";
import { isGameId } from "../games";
import { getServer } from "../servers";
import { sql, withTimeout } from "../db";
import { getMember, memberProfile } from "../supabase/server";
import { discordId, getMembership } from "../boosts/membership";
import { MIN_DISCORD_ACCOUNT_AGE_DAYS } from "../boosts/config";
import { sendReportAlert } from "./alerts";
import { REPORT_MAX_LENGTH, REPORT_MIN_LENGTH, REPORTS_PER_DAY } from "./config";

export type ReportResult = { ok: true } | { ok: false; error: string; joinDiscord?: boolean };

/** Report a server to the admins. A reason is required. */
export async function reportServer(game: string, id: string, reason: string): Promise<ReportResult> {
  const user = await getMember();
  if (!user) return { ok: false, error: "Sign in to report a server." };
  if (!isGameId(game) || typeof id !== "string" || id.length === 0 || id.length > 120) return { ok: false, error: "Unknown server." };
  // Forms send line breaks as \r\n; count and store them as one character, and cap blank runs.
  const text = typeof reason === "string" ? reason.replace(/\r\n?/g, "\n").replace(/\n{3,}/g, "\n\n").trim() : "";
  if (text.length < REPORT_MIN_LENGTH || text.length > REPORT_MAX_LENGTH) {
    return { ok: false, error: `Please give a reason of ${REPORT_MIN_LENGTH} to ${REPORT_MAX_LENGTH} characters.` };
  }

  // Same rules as reviewing: Discord sign-in, not a brand new account, and in our server.
  const discord = discordId(user);
  if (!discord) return { ok: false, error: "Sign in with Discord to report a server." };
  const createdAt = Number((BigInt(discord) >> BigInt(22)) + BigInt(1420070400000));
  if ((Date.now() - createdAt) / 86_400_000 < MIN_DISCORD_ACCOUNT_AGE_DAYS) {
    return { ok: false, error: `Your Discord account needs to be at least ${MIN_DISCORD_ACCOUNT_AGE_DAYS} days old to report.` };
  }
  const membership = await getMembership(discord);
  if (membership === "not_member") return { ok: false, error: "Join our Discord server to report a server.", joinDiscord: true };
  if (membership === "unknown") return { ok: false, error: "We couldn't check your Discord membership. Try again in a minute." };

  const server = await getServer(game, id);
  if (!server) return { ok: false, error: "That server isn't online right now, so it can't be reported." };

  const db = sql();
  if (!db) return { ok: false, error: "Reports are unavailable right now." };
  try {
    const [ban] = await withTimeout(db`select 1 from site_admin.ban where discord_id = ${discord}`);
    if (ban) return { ok: false, error: "Your account can't send reports." };

    const [day] = await withTimeout(
      db<{ n: number }[]>`
        select count(*)::int as n from reports.report
        where user_id = ${user.id}::uuid and created_at >= date_trunc('day', now(), 'UTC')`,
    );
    if (day.n >= REPORTS_PER_DAY) return { ok: false, error: "You've sent all your reports for today. Try again tomorrow." };

    const rows = await withTimeout(db`
      insert into reports.report (user_id, game, ext_id, server_name, reason)
      values (${user.id}::uuid, ${game}, ${id}, ${server.name.slice(0, 120)}, ${text})
      on conflict (user_id, game, ext_id) where status = 'open' do nothing
      returning id`);
    if (rows.length === 0) return { ok: false, error: "You've already reported this server. An admin will look at it." };
    // Sent after the reply, so Discord can never slow down or fail a report.
    after(() => sendReportAlert(game, id, server.name, text, memberProfile(user).name));
    return { ok: true };
  } catch (e) {
    console.error("reportServer failed", e);
    return { ok: false, error: "Something went wrong. Try again." };
  }
}
