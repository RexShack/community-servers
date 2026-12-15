// What owners of claimed servers have customised. Read through Supabase's REST API (the public
// `server_profiles` function), which is safe inside cached page renders. Everything here copes
// with the claims tables not existing yet: the site simply shows no profiles.
import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { GameId } from "../games";
import { rpc } from "../site-content/queries";
import { AUTH_ENABLED } from "../supabase/env";
import type { ServerSummary } from "../types";

export const CLAIMS_TAG = "claims";

export type Profile = {
  description: string;
  discord: string;
  website: string;
  banner: string;
  framework: string;
  style: string;
  whitelist: boolean | null;
  voice: boolean | null;
};

export async function getProfiles(game: GameId): Promise<Record<string, Profile>> {
  "use cache";
  cacheTag(CLAIMS_TAG);
  cacheLife({ stale: 30, revalidate: 60, expire: 600 });
  if (!AUTH_ENABLED) return {};
  try {
    const rows = await rpc<Profile & { ext_id: string }>("server_profiles", { p_game: game });
    return Object.fromEntries(rows.map(({ ext_id, ...profile }) => [ext_id, profile]));
  } catch (e) {
    // The function doesn't exist until db/claims.sql has been applied. Check again in a few minutes.
    const missing = e instanceof Error && /HTTP 404/.test(e.message);
    if (missing) {
      cacheLife("minutes");
    } else {
      cacheLife("seconds");
      console.error("getProfiles failed", e);
    }
    return {};
  }
}

/** Put an owner's customisations over what the server list says. Empty fields change nothing. */
export function applyProfile<T extends ServerSummary>(server: T, profile: Profile | undefined): T {
  if (!profile) return server;
  return {
    ...server,
    verified: true,
    description: profile.description || server.description,
    discord: profile.discord || server.discord,
    framework: profile.framework || server.framework,
    styles: profile.style ? [profile.style] : server.styles,
    whitelist: profile.whitelist ?? server.whitelist,
    voice: profile.voice ?? server.voice,
  };
}
