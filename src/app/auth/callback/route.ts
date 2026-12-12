// Discord (OAuth) sign-in lands here with a one-time code, which becomes the session cookie.
import { NextResponse, type NextRequest } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const raw = url.searchParams.get("next") ?? "/";
  const next = raw.startsWith("/") && !raw.startsWith("//") && !raw.startsWith("/\\") ? raw : "/";
  const supabase = await supabaseServer();
  if (code && supabase) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, url.origin));
    console.error("Sign-in failed", error.message);
  }
  const fail = new URL("/login", url.origin);
  fail.searchParams.set("error", "1");
  fail.searchParams.set("next", next);
  return NextResponse.redirect(fail);
}
