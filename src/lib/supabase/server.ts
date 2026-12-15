import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { createServerClient } from "@supabase/ssr";
import type { User } from "@supabase/supabase-js";
import { AUTH_ENABLED, SUPABASE_KEY, SUPABASE_URL } from "./env";

/** Supabase client bound to this request's auth cookies. null when auth isn't configured. */
export async function supabaseServer() {
  if (!AUTH_ENABLED) return null;
  const store = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // Server Components can't set cookies. The proxy refreshes the session instead.
        }
      },
    },
  });
}

/**
 * The signed-in member, checked with the Supabase Auth server (not just read from the cookie),
 * or null. Safe to use for authorization.
 */
export const getMember = cache(async (): Promise<User | null> => {
  // Auth checks token expiry against the clock, so this can only run at request time.
  await connection();
  const supabase = await supabaseServer();
  if (!supabase) return null;
  // Skip the network call for visitors who have never signed in.
  const store = await cookies();
  if (!store.getAll().some((c) => c.name.startsWith("sb-"))) return null;
  const { data, error } = await supabase.auth.getUser();
  if (error) return null;
  return data.user;
});

/** Name and avatar to show in the header. */
export function memberProfile(user: User) {
  const m = user.user_metadata ?? {};
  const name = String(m.full_name || m.name || m.user_name || m.preferred_username || user.email?.split("@")[0] || "Member");
  const avatar = typeof m.avatar_url === "string" && m.avatar_url.startsWith("https://") ? m.avatar_url : null;
  return { name: name.slice(0, 40), avatar };
}
