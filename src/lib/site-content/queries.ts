// What admins control that visitors see: hidden and featured servers, and the announcement banner.
// Read through Supabase's REST API (public functions), which is safe inside cached page renders.
import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { GameId } from "../games";
import { AUTH_ENABLED, SUPABASE_KEY, SUPABASE_URL } from "../supabase/env";

export const MODERATION_TAG = "moderation";
export const ANNOUNCEMENT_TAG = "announcement";

export async function rpc<T>(name: string, args: Record<string, unknown>): Promise<T[]> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${name}`, {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
    body: JSON.stringify(args),
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return (await res.json()) as T[];
}

export async function getServerFlags(game: GameId): Promise<{ hidden: string[]; featured: string[] }> {
  "use cache";
  cacheTag(MODERATION_TAG);
  cacheLife({ stale: 30, revalidate: 60, expire: 600 });
  if (!AUTH_ENABLED) return { hidden: [], featured: [] };
  try {
    const rows = await rpc<{ ext_id: string; hidden: boolean; featured: boolean }>("site_server_flags", { p_game: game });
    return {
      hidden: rows.filter((r) => r.hidden).map((r) => r.ext_id),
      featured: rows.filter((r) => r.featured).map((r) => r.ext_id),
    };
  } catch (e) {
    cacheLife("seconds");
    console.error("getServerFlags failed", e);
    return { hidden: [], featured: [] };
  }
}

export async function getAnnouncement(): Promise<{ message: string; link: string } | null> {
  "use cache";
  cacheTag(ANNOUNCEMENT_TAG);
  cacheLife({ stale: 30, revalidate: 60, expire: 600 });
  if (!AUTH_ENABLED) return null;
  try {
    const [row] = await rpc<{ message: string; link: string }>("site_announcement", {});
    return row ?? null;
  } catch (e) {
    cacheLife("seconds");
    console.error("getAnnouncement failed", e);
    return null;
  }
}
