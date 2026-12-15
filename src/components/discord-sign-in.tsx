"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { DiscordIcon } from "./discord-icon";
import { safePath } from "@/lib/safe-path";
import { supabaseBrowser } from "@/lib/supabase/client";
import { AUTH_ENABLED } from "@/lib/supabase/env";

export function DiscordSignIn() {
  const params = useSearchParams();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(params.get("error") ? "Sign-in didn't complete. Please try again." : "");
  const next = safePath(params.get("next"));

  async function signIn() {
    setBusy(true);
    setError("");
    const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
    const { error } = await supabaseBrowser().auth.signInWithOAuth({ provider: "discord", options: { redirectTo, scopes: "identify email" } });
    if (error) {
      setError(error.message);
      setBusy(false);
    }
  }

  if (!AUTH_ENABLED) return <p className="text-sm text-muted">Sign-in isn&apos;t set up on this deployment.</p>;

  return (
    <div>
      <button
        onClick={signIn}
        disabled={busy}
        className="flex w-full items-center justify-center gap-2.5 rounded-lg bg-[#5865F2] px-4 py-3 text-sm font-medium text-white transition hover:bg-[#4752c4] disabled:opacity-60"
      >
        <DiscordIcon className="h-5 w-5" />
        {busy ? "Opening Discord…" : "Continue with Discord"}
      </button>
      {error && <p className="mt-3 text-sm text-[#f87171]">{error}</p>}
    </div>
  );
}
