"use server";

import { redirect } from "next/navigation";
import { safePath } from "@/lib/safe-path";
import { supabaseServer } from "@/lib/supabase/server";

export async function signOut(formData: FormData) {
  const supabase = await supabaseServer();
  await supabase?.auth.signOut();
  redirect(safePath(formData.get("next")));
}
