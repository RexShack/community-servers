import Link from "next/link";
import { connection } from "next/server";
import type { GameId } from "@/lib/games";
import { getMember } from "@/lib/supabase/server";
import { ReportButton } from "./report-button";

/** The "report this server" control. Reads cookies: keep it in Suspense. */
export async function ReportSection({ game, id }: { game: GameId; id: string }) {
  await connection();
  const user = await getMember();
  if (!user) {
    return (
      <p className="mt-6 text-xs text-muted">
        <Link href={`/login?next=/${game}/${id}`} prefetch={false} className="underline underline-offset-2 hover:text-foreground">
          Sign in with Discord
        </Link>{" "}
        to report this server.
      </p>
    );
  }
  return <ReportButton key={`${game}/${id}`} game={game} id={id} />;
}
