// Who may use /admin. Every admin page and every admin action calls requireAdmin().
import "server-only";
import { cache } from "react";
import { notFound } from "next/navigation";
import { sql, withTimeout } from "../db";
import { getMember, memberProfile } from "../supabase/server";

export type Admin = { discordId: string; name: string; role: "owner" | "admin" };

/** The signed-in admin, or null. Fails closed: no database or an error means nobody is an admin. */
export const getAdmin = cache(async (): Promise<Admin | null> => {
  const user = await getMember();
  const db = user && sql();
  if (!user || !db) return null;
  try {
    // The Discord id comes from Supabase Auth's own identity record, never from editable profile data.
    const [row] = await withTimeout(
      db<{ discord_id: string; role: Admin["role"] }[]>`
        select a.discord_id, a.role from auth.identities i
        join site_admin.admin a on a.discord_id = i.provider_id
        where i.user_id = ${user.id}::uuid and i.provider = 'discord'`,
    );
    return row ? { discordId: row.discord_id, role: row.role, name: memberProfile(user).name } : null;
  } catch (e) {
    console.error("getAdmin failed", e);
    return null;
  }
});

/** 404 for everyone who isn't an admin (or isn't the owner, when ownerOnly). */
export async function requireAdmin({ ownerOnly = false } = {}): Promise<Admin> {
  const admin = await getAdmin();
  if (!admin || (ownerOnly && admin.role !== "owner")) notFound();
  return admin;
}
