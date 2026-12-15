"use server";

// Every exported function here is a public endpoint: each one checks who is calling, and that the
// caller owns the server, before it does anything.
import { createHash, randomBytes } from "node:crypto";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { isGameId, type GameId } from "../games";
import { sql, withTimeout } from "../db";
import { getMember } from "../supabase/server";
import { discordId } from "../boosts/membership";
import { getServer } from "../servers";
import { fetchServerVars } from "../providers/cfx";
import { discordUrl } from "../types";
import { FRAMEWORKS, STYLES } from "../server-meta";
import { DESCRIPTION_MAX, MAX_PENDING_CLAIMS, SERVER_ID, VERIFY_VAR } from "./config";
import { CLAIMS_TAG } from "./queries";
import { assertSafeWebhookUrl, deliver } from "./webhook";

const sha256 = (v: string) => createHash("sha256").update(v).digest("hex");

function target(formData: FormData): { game: GameId; id: string } | null {
  const game = String(formData.get("game") ?? "");
  const id = String(formData.get("id") ?? "");
  return isGameId(game) && SERVER_ID.test(id) ? { game, id } : null;
}

/** Back to the manage page with a message code (see MESSAGES on that page). */
function back(game: string, id: string, msg: string): never {
  redirect(`/manage/${game}/${id}?msg=${msg}`);
}

async function member() {
  const user = await getMember();
  const discord = user ? discordId(user) : null;
  return user && discord ? { user, discord } : null;
}

async function isBanned(discord: string) {
  const db = sql();
  if (!db) return true;
  try {
    const [ban] = await withTimeout(db`select 1 from site_admin.ban where discord_id = ${discord}`);
    return Boolean(ban);
  } catch {
    return true;
  }
}

/** Whether this member owns the server. Fails closed. */
async function owns(userId: string, game: GameId, id: string) {
  const db = sql();
  if (!db) return false;
  try {
    const [row] = await withTimeout(db`select 1 from claims.server where game = ${game} and ext_id = ${id} and user_id = ${userId}::uuid`);
    return Boolean(row);
  } catch (e) {
    console.error("owns failed", e);
    return false;
  }
}

/** Start claiming a server: hands out the code the owner must put in the server's config. */
export async function startClaim(formData: FormData): Promise<void> {
  const t = target(formData);
  if (!t) redirect("/");
  const who = await member();
  if (!who) back(t.game, t.id, "signin");
  if (await isBanned(who.discord)) back(t.game, t.id, "banned");
  if (!(await getServer(t.game, t.id))) back(t.game, t.id, "offline");
  const db = sql();
  if (!db) back(t.game, t.id, "error");
  let result = "started";
  try {
    const [count] = await withTimeout(db<{ n: number }[]>`select count(*)::int as n from claims.pending where user_id = ${who.user.id}::uuid`);
    if (count.n >= MAX_PENDING_CLAIMS) {
      result = "toomany";
    } else {
      await withTimeout(db`
        insert into claims.pending (user_id, game, ext_id, token)
        values (${who.user.id}::uuid, ${t.game}, ${t.id}, ${`gs-${randomBytes(12).toString("hex")}`})
        on conflict (user_id, game, ext_id) do nothing`);
    }
  } catch (e) {
    console.error("startClaim failed", e);
    result = "error";
  }
  back(t.game, t.id, result);
}

/** Check the server's public settings for the member's code. Whoever can edit them runs the server. */
export async function verifyClaim(formData: FormData): Promise<void> {
  const t = target(formData);
  if (!t) redirect("/");
  const who = await member();
  if (!who) back(t.game, t.id, "signin");
  if (await isBanned(who.discord)) back(t.game, t.id, "banned");
  const db = sql();
  if (!db) back(t.game, t.id, "error");
  let result = "verified";
  try {
    const [pending] = await withTimeout(
      db<{ token: string }[]>`select token from claims.pending where user_id = ${who.user.id}::uuid and game = ${t.game} and ext_id = ${t.id}`,
    );
    if (!pending) {
      result = "nopending";
    } else {
      const vars = await fetchServerVars(t.id);
      const found = vars && Object.entries(vars).find(([k]) => k.toLowerCase() === VERIFY_VAR)?.[1];
      if (!vars) result = "offline";
      else if (found?.trim() !== pending.token) result = "notfound";
      else {
        const server = await getServer(t.game, t.id);
        // Showing the code is proof of control, so it also takes over from an earlier owner.
        await withTimeout(db`delete from claims.server where game = ${t.game} and ext_id = ${t.id} and user_id <> ${who.user.id}::uuid`);
        await withTimeout(db`
          insert into claims.server (game, ext_id, user_id, discord_id, server_name, vote_secret)
          values (${t.game}, ${t.id}, ${who.user.id}::uuid, ${who.discord}, ${(server?.name ?? t.id).slice(0, 120)}, ${randomBytes(24).toString("hex")})
          on conflict (game, ext_id) do nothing`);
        await withTimeout(db`delete from claims.pending where game = ${t.game} and ext_id = ${t.id}`);
        updateTag(CLAIMS_TAG);
      }
    }
  } catch (e) {
    console.error("verifyClaim failed", e);
    result = "error";
  }
  back(t.game, t.id, result);
}

function cleanUrl(raw: FormDataEntryValue | null, max: number): string | null {
  const t = String(raw ?? "").trim();
  if (!t) return "";
  if (t.length > max) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`);
    if (u.protocol !== "https:" || u.username || u.password || !u.hostname.includes(".")) return null;
    return u.toString();
  } catch {
    return null;
  }
}

const triState = (v: FormDataEntryValue | null) => (v === "yes" ? true : v === "no" ? false : null);

/** Save the public details of a claimed page. */
export async function saveProfile(formData: FormData): Promise<void> {
  const t = target(formData);
  if (!t) redirect("/");
  const who = await member();
  if (!who || !(await owns(who.user.id, t.game, t.id))) back(t.game, t.id, "signin");

  const description = String(formData.get("description") ?? "").replace(/[\u0000-\u001f]+/g, " ").replace(/\s+/g, " ").trim();
  if (description.length > DESCRIPTION_MAX) back(t.game, t.id, "bigtext");
  const discordRaw = String(formData.get("discord") ?? "").trim();
  const discord = discordRaw ? discordUrl(discordRaw) : "";
  if (discord === null) back(t.game, t.id, "baddiscord");
  const website = cleanUrl(formData.get("website"), 200);
  const banner = cleanUrl(formData.get("banner"), 300);
  if (website === null || banner === null) back(t.game, t.id, "badlink");
  const framework = String(formData.get("framework") ?? "");
  const style = String(formData.get("style") ?? "");
  if (framework && !FRAMEWORKS.some((f) => f.id === framework && f.games.includes(t.game))) back(t.game, t.id, "bad");
  if (style && !STYLES.some((s) => s.id === style)) back(t.game, t.id, "bad");

  const db = sql();
  if (!db) back(t.game, t.id, "error");
  let result = "saved";
  try {
    await withTimeout(db`
      update claims.server set description = ${description}, discord = ${discord}, website = ${website}, banner = ${banner},
        framework = ${framework}, style = ${style}, whitelist = ${triState(formData.get("whitelist"))}, voice = ${triState(formData.get("voice"))},
        updated_at = now()
      where game = ${t.game} and ext_id = ${t.id} and user_id = ${who.user.id}::uuid`);
    updateTag(CLAIMS_TAG);
  } catch (e) {
    console.error("saveProfile failed", e);
    result = "error";
  }
  back(t.game, t.id, result);
}

/** Set, replace or clear the vote webhook. The URL is checked before it is stored. */
export async function saveWebhook(formData: FormData): Promise<void> {
  const t = target(formData);
  if (!t) redirect("/");
  const who = await member();
  if (!who || !(await owns(who.user.id, t.game, t.id))) back(t.game, t.id, "signin");
  const db = sql();
  if (!db) back(t.game, t.id, "error");
  const clear = formData.get("clear") !== null;
  const raw = String(formData.get("url") ?? "").trim();
  if (!clear && !raw) back(t.game, t.id, "bad");
  if (!clear) {
    try {
      await assertSafeWebhookUrl(raw);
    } catch {
      back(t.game, t.id, "badhook");
    }
  }
  let result = clear ? "hookcleared" : "hooksaved";
  try {
    await withTimeout(db`
      update claims.server set vote_webhook_url = ${clear ? "" : raw}, vote_last_error = null, vote_last_sent_at = null, updated_at = now()
      where game = ${t.game} and ext_id = ${t.id} and user_id = ${who.user.id}::uuid`);
  } catch (e) {
    console.error("saveWebhook failed", e);
    result = "error";
  }
  back(t.game, t.id, result);
}

/** Send a sample vote to the saved webhook so the owner can see it working. */
export async function testWebhook(formData: FormData): Promise<void> {
  const t = target(formData);
  if (!t) redirect("/");
  const who = await member();
  if (!who || !(await owns(who.user.id, t.game, t.id))) back(t.game, t.id, "signin");
  const db = sql();
  if (!db) back(t.game, t.id, "error");
  let result = "hooktested";
  try {
    const [row] = await withTimeout(
      db<{ vote_webhook_url: string; vote_secret: string; server_name: string }[]>`
        select vote_webhook_url, vote_secret, server_name from claims.server where game = ${t.game} and ext_id = ${t.id} and user_id = ${who.user.id}::uuid`,
    );
    if (!row?.vote_webhook_url) {
      result = "nohook";
    } else {
      const error = await deliver(row.vote_webhook_url, row.vote_secret, {
        event: "test", game: t.game, serverId: t.id, serverName: row.server_name || t.id, voter: { discordId: who.discord, name: "Test voter" },
      });
      await withTimeout(db`update claims.server set vote_last_error = ${error} where game = ${t.game} and ext_id = ${t.id}`);
      if (error) result = "hookfailed";
    }
  } catch (e) {
    console.error("testWebhook failed", e);
    result = "error";
  }
  back(t.game, t.id, result);
}

export type KeyResult = { ok: true; key: string } | { ok: false; error: string };

/** Make a new API key for the vote-check endpoint. The key is shown once; only its hash is kept. */
export async function createApiKey(game: string, id: string): Promise<KeyResult> {
  if (!isGameId(game) || !SERVER_ID.test(id)) return { ok: false, error: "Unknown server." };
  const who = await member();
  if (!who || !(await owns(who.user.id, game, id))) return { ok: false, error: "Only the server's owner can do that." };
  const db = sql();
  if (!db) return { ok: false, error: "Unavailable right now." };
  const key = `gsk_${randomBytes(24).toString("base64url")}`;
  try {
    await withTimeout(db`
      update claims.server set api_key_hash = ${sha256(key)}, updated_at = now()
      where game = ${game} and ext_id = ${id} and user_id = ${who.user.id}::uuid`);
    return { ok: true, key };
  } catch (e) {
    console.error("createApiKey failed", e);
    return { ok: false, error: "Something went wrong. Try again." };
  }
}

/** Give the page back: removes the owner's customisations, webhook and key. */
export async function releaseClaim(formData: FormData): Promise<void> {
  const t = target(formData);
  if (!t) redirect("/");
  const who = await member();
  if (!who || !(await owns(who.user.id, t.game, t.id))) back(t.game, t.id, "signin");
  const db = sql();
  if (!db) back(t.game, t.id, "error");
  let result = "released";
  try {
    await withTimeout(db`delete from claims.server where game = ${t.game} and ext_id = ${t.id} and user_id = ${who.user.id}::uuid`);
    updateTag(CLAIMS_TAG);
  } catch (e) {
    console.error("releaseClaim failed", e);
    result = "error";
  }
  back(t.game, t.id, result);
}
