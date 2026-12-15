"use server";

// Every exported function here is a public endpoint: each one must call requireAdmin() first.
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { sql } from "../db";
import { isGameId } from "../games";
import { BOOSTS_TAG } from "../boosts/queries";
import { REVIEWS_TAG } from "../reviews/queries";
import { ANNOUNCEMENT_TAG, MODERATION_TAG } from "../site-content/queries";
import { requireAdmin, type Admin } from "./auth";
import { WEBHOOK_URL, sendTestAlert } from "../boosts/alerts";

const text = (f: FormData, key: string, max = 200) => String(f.get(key) ?? "").trim().slice(0, max);
const isDiscordId = (v: string) => /^\d{15,22}$/.test(v);

type Tx = NonNullable<ReturnType<typeof sql>>;

/** Run a change and its audit entry together. */
async function audited(admin: Admin, action: string, detail: string, change: (tx: Tx) => Promise<unknown>) {
  const db = sql();
  if (!db) throw new Error("No database");
  await db.begin(async (t) => {
    const tx = t as unknown as Tx;
    await change(tx);
    await tx`insert into site_admin.audit (actor_id, actor_name, action, detail)
      values (${admin.discordId}, ${admin.name}, ${action}, ${detail})`;
  });
}

/** Back to the page the form was on, with a message code. */
function done(path: string, msg: string): never {
  redirect(`${path}?msg=${msg}`);
}

export async function removeBoost(f: FormData) {
  const admin = await requireAdmin();
  const id = text(f, "id", 20);
  if (!/^\d+$/.test(id)) done("/admin/boosts", "bad");
  await audited(admin, "remove boost", `boost #${id}, ${text(f, "label")}`, (tx) => tx`delete from boosts.boost where id = ${id}`);
  updateTag(BOOSTS_TAG);
  done("/admin/boosts", "removed");
}

export async function removeMemberBoosts(f: FormData) {
  const admin = await requireAdmin();
  const id = text(f, "discordId", 22);
  if (!isDiscordId(id)) done("/admin/boosts", "bad");
  await audited(admin, "remove all boosts", `member ${id}`, (tx) => tx`
    delete from boosts.boost where user_id in
      (select user_id from auth.identities where provider = 'discord' and provider_id = ${id})`);
  updateTag(BOOSTS_TAG);
  done("/admin/boosts", "removed");
}

export async function setReviewHidden(f: FormData) {
  const admin = await requireAdmin();
  const id = text(f, "id", 18);
  const on = text(f, "on", 1) === "1";
  if (!/^\d+$/.test(id)) done("/admin/reviews", "bad");
  await audited(admin, on ? "hide review" : "unhide review", `review #${id}`, (tx) => tx`
    update reviews.review set hidden = ${on} where id = ${id}`);
  updateTag(REVIEWS_TAG);
  done("/admin/reviews", "saved");
}

export async function removeReview(f: FormData) {
  const admin = await requireAdmin();
  const id = text(f, "id", 18);
  if (!/^\d+$/.test(id)) done("/admin/reviews", "bad");
  await audited(admin, "delete review", `review #${id}`, (tx) => tx`delete from reviews.review where id = ${id}`);
  updateTag(REVIEWS_TAG);
  done("/admin/reviews", "removed");
}

/** Mark a member report as handled (resolved) or dismissed. */
export async function handleReport(f: FormData) {
  const admin = await requireAdmin();
  const id = text(f, "id", 18);
  const status = text(f, "status", 10);
  if (!/^\d+$/.test(id) || (status !== "resolved" && status !== "dismissed")) done("/admin/reports", "bad");
  await audited(admin, `${status} report`, `report #${id}`, (tx) => tx`
    update reports.report set status = ${status}, handled_by = ${admin.discordId}, handled_at = now()
    where id = ${id} and status = 'open'`);
  done("/admin/reports", status === "resolved" ? "saved" : "dismissed");
}

export async function banMember(f: FormData) {
  const admin = await requireAdmin();
  const id = text(f, "discordId", 22);
  const reason = text(f, "reason");
  if (!isDiscordId(id)) done("/admin/boosts", "bad");
  const db = sql();
  const [target] = db ? await db`select 1 from site_admin.admin where discord_id = ${id}` : [];
  if (target) done("/admin/boosts", "isadmin");
  await audited(admin, "ban", `member ${id}${reason ? `: ${reason}` : ""}`, (tx) => tx`
    insert into site_admin.ban (discord_id, reason, created_by) values (${id}, ${reason}, ${admin.discordId})
    on conflict (discord_id) do update set reason = excluded.reason, created_by = excluded.created_by`);
  done("/admin/boosts", "banned");
}

export async function unbanMember(f: FormData) {
  const admin = await requireAdmin();
  const id = text(f, "discordId", 22);
  if (!isDiscordId(id)) done("/admin/boosts", "bad");
  await audited(admin, "unban", `member ${id}`, (tx) => tx`delete from site_admin.ban where discord_id = ${id}`);
  done("/admin/boosts", "unbanned");
}

/** Hide/unhide or feature/unfeature a server. */
export async function setServerFlag(f: FormData) {
  const admin = await requireAdmin();
  const game = text(f, "game", 10);
  const extId = text(f, "extId", 120);
  const name = text(f, "name");
  const flag = text(f, "flag", 10);
  const on = text(f, "on", 1) === "1";
  if (!isGameId(game) || !extId || (flag !== "hidden" && flag !== "featured")) done("/admin/servers", "bad");
  const verb = flag === "hidden" ? (on ? "hide" : "unhide") : on ? "feature" : "unfeature";
  await audited(admin, `${verb} server`, `${game}/${extId} ${name}`, async (tx) => {
    await tx`insert into site_admin.server_flag (game, ext_id, name, updated_by)
      values (${game}, ${extId}, ${name}, ${admin.discordId}) on conflict (game, ext_id) do nothing`;
    // A hidden server can't also be featured.
    if (flag === "hidden") {
      await tx`update site_admin.server_flag set hidden = ${on}, featured = featured and not ${on},
        updated_by = ${admin.discordId}, updated_at = now() where game = ${game} and ext_id = ${extId}`;
    } else {
      await tx`update site_admin.server_flag set featured = ${on}, hidden = hidden and not ${on},
        updated_by = ${admin.discordId}, updated_at = now() where game = ${game} and ext_id = ${extId}`;
    }
    await tx`delete from site_admin.server_flag where game = ${game} and ext_id = ${extId} and not hidden and not featured`;
  });
  updateTag(MODERATION_TAG);
  done("/admin/servers", "saved");
}

export async function saveAnnouncement(f: FormData) {
  const admin = await requireAdmin();
  const message = text(f, "message", 240);
  const link = text(f, "link", 300);
  const enabled = f.get("enabled") === "on";
  // Only https links or paths on this site.
  if (link && !/^(https:\/\/\S+|\/(?![/\\])\S*)$/.test(link)) done("/admin/announcement", "badlink");
  await audited(admin, "announcement", `${enabled ? "on" : "off"}: ${message}`, (tx) => tx`
    insert into site_admin.announcement (id, message, link, enabled, updated_by, updated_at)
    values (1, ${message}, ${link}, ${enabled}, ${admin.discordId}, now())
    on conflict (id) do update set message = excluded.message, link = excluded.link,
      enabled = excluded.enabled, updated_by = excluded.updated_by, updated_at = now()`);
  updateTag(ANNOUNCEMENT_TAG);
  done("/admin/announcement", "saved");
}

export async function addAdmin(f: FormData) {
  const admin = await requireAdmin({ ownerOnly: true });
  const id = text(f, "discordId", 22);
  const note = text(f, "note", 80);
  if (!isDiscordId(id)) done("/admin/admins", "bad");
  await audited(admin, "add admin", `${id} ${note}`, (tx) => tx`
    insert into site_admin.admin (discord_id, note, added_by) values (${id}, ${note}, ${admin.discordId})
    on conflict (discord_id) do nothing`);
  done("/admin/admins", "saved");
}

export async function removeAdmin(f: FormData) {
  const admin = await requireAdmin({ ownerOnly: true });
  const id = text(f, "discordId", 22);
  if (!isDiscordId(id)) done("/admin/admins", "bad");
  // Owners can't be removed here, so the site can't be left without one.
  await audited(admin, "remove admin", id, (tx) => tx`delete from site_admin.admin where discord_id = ${id} and role <> 'owner'`);
  done("/admin/admins", "removed");
}

export async function addWebhook(f: FormData) {
  const admin = await requireAdmin();
  const label = text(f, "label", 60);
  const url = text(f, "url", 300);
  const game = text(f, "game", 10);
  const showMember = f.get("showMember") === "on";
  const kind = text(f, "kind", 10) === "report" ? "report" : "boost";
  if (!label || (game && !isGameId(game))) done("/admin/webhooks", "bad");
  if (!WEBHOOK_URL.test(url)) done("/admin/webhooks", "badhook");
  // The URL is a secret, so it stays out of the activity log.
  await audited(admin, "add webhook", `${label} (${kind}, ${game || "all games"})`, (tx) => tx`
    insert into site_admin.webhook (label, url, game, show_member, kind, created_by)
    values (${label}, ${url}, ${game || null}, ${showMember}, ${kind}, ${admin.discordId})`);
  done("/admin/webhooks", "saved");
}

export async function updateWebhook(f: FormData) {
  const admin = await requireAdmin();
  const id = hookId(f);
  const label = text(f, "label", 60);
  const url = text(f, "url", 300);
  const game = text(f, "game", 10);
  const showMember = f.get("showMember") === "on";
  const kind = text(f, "kind", 10) === "report" ? "report" : "boost";
  if (!label || (game && !isGameId(game))) done("/admin/webhooks", "bad");
  // A blank URL keeps the saved one. The URL is a secret, so it stays out of the activity log.
  if (url && !WEBHOOK_URL.test(url)) done("/admin/webhooks", "badhook");
  await audited(admin, "edit webhook", `#${id} ${label} (${kind}, ${game || "all games"})${url ? ", new URL" : ""}`, (tx) => tx`
    update site_admin.webhook set label = ${label}, game = ${game || null}, show_member = ${showMember}, kind = ${kind},
      url = coalesce(${url || null}, url), last_error = case when ${url !== ""} then null else last_error end
    where id = ${id}`);
  done("/admin/webhooks", "saved");
}

/** The webhook id from the form, checked. */
function hookId(f: FormData) {
  const id = text(f, "id", 18);
  if (!/^\d+$/.test(id)) done("/admin/webhooks", "bad");
  return id;
}

export async function toggleWebhook(f: FormData) {
  const admin = await requireAdmin();
  const id = hookId(f);
  await audited(admin, "turn webhook on/off", `#${id}`, (tx) => tx`update site_admin.webhook set enabled = not enabled where id = ${id}`);
  done("/admin/webhooks", "saved");
}

export async function removeWebhook(f: FormData) {
  const admin = await requireAdmin();
  const id = hookId(f);
  await audited(admin, "delete webhook", `#${id}`, (tx) => tx`delete from site_admin.webhook where id = ${id}`);
  done("/admin/webhooks", "removed");
}

export async function testWebhook(f: FormData) {
  await requireAdmin();
  const id = hookId(f);
  const [hook] = await sql()!<{ id: string; url: string; kind: string }[]>`select id, url, kind from site_admin.webhook where id = ${id}`;
  if (!hook) done("/admin/webhooks", "bad");
  done("/admin/webhooks", (await sendTestAlert(hook)) ? "tested" : "testfail");
}
