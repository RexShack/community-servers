/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { getMember, memberProfile } from "@/lib/supabase/server";
import { AUTH_ENABLED } from "@/lib/supabase/env";
import { signOut } from "@/app/auth/actions";
import { getAdmin } from "@/lib/admin/auth";

/** Header sign-in link, or the member's name with a sign-out button. Reads cookies: keep it in Suspense. */
export async function UserMenu() {
  if (!AUTH_ENABLED) return null;
  const user = await getMember();
  if (!user) {
    return (
      <Link href="/login" prefetch={false} className="rounded-md border border-border-strong px-3 py-1.5 text-sm transition hover:bg-surface-2">
        Sign in
      </Link>
    );
  }
  const { name, avatar } = memberProfile(user);
  const admin = await getAdmin();
  return (
    <details className="relative">
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-md px-2 py-1 text-sm hover:bg-surface-2">
        {avatar ? (
          <img src={avatar} alt="" width={24} height={24} className="h-6 w-6 rounded-full" referrerPolicy="no-referrer" />
        ) : (
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-surface-3 text-xs">{name[0]?.toUpperCase()}</span>
        )}
        <span className="hidden max-w-32 truncate sm:inline">{name}</span>
      </summary>
      <div className="absolute right-0 mt-2 w-44 overflow-hidden rounded-lg border border-border bg-surface text-sm shadow-xl">
        <p className="truncate border-b border-border px-3 py-2 text-xs text-muted">Signed in as {name}</p>
        {admin && (
          <Link href="/admin" prefetch={false} className="block px-3 py-2 text-muted hover:bg-surface-2 hover:text-foreground">
            Admin
          </Link>
        )}
        <form action={signOut}>
          <input type="hidden" name="next" value="/" />
          <button className="w-full px-3 py-2 text-left text-muted hover:bg-surface-2 hover:text-foreground">Sign out</button>
        </form>
      </div>
    </details>
  );
}

export function UserMenuFallback() {
  return AUTH_ENABLED ? <span className="inline-block h-8 w-16 rounded-md bg-surface-2" /> : null;
}
