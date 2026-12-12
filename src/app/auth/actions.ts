"use server";

import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";

export async function signOut(formData: FormData) {
  const supabase = await supabaseServer();
  await supabase?.auth.signOut();
  redirect(safeNext(formData.get("next")));
}

/** Only same-site paths, so sign-in links can't be used as open redirects. */
function safeNext(v: FormDataEntryValue | null) {
  const s = typeof v === "string" ? v : "/";
  return s.startsWith("/") && !s.startsWith("//") && !s.startsWith("/\\") ? s : "/";
}
