import Link from "next/link";
import { connection } from "next/server";
import { sql, withTimeout } from "@/lib/db";
import type { GameId } from "@/lib/games";
import { getMember } from "@/lib/supabase/server";
import { AUTH_ENABLED } from "@/lib/supabase/env";

/** "Manage this page" for its owner, "Own this server? Claim it" for everyone else. Reads cookies: keep it in Suspense. */
export async function ManageLink({ game, id }: { game: GameId; id: string }) {
  if (!AUTH_ENABLED) return null;
  await connection();
  const user = await getMember();
  const db = user && sql();
  let owner = false;
  if (user && db) {
    try {
      const [row] = await withTimeout(db`select 1 from claims.server where game = ${game} and ext_id = ${id} and user_id = ${user.id}::uuid`);
      owner = Boolean(row);
    } catch {
      // The claims tables may not exist yet: show the claim link.
    }
  }
  return (
    <Link href={`/manage/${game}/${id}`} prefetch={false} className="block text-sm text-muted underline underline-offset-2 hover:text-foreground">
      {owner ? "Manage this page" : "Own this server? Claim it"}
    </Link>
  );
}
