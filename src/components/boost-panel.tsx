import { connection } from "next/server";
import type { GameId } from "@/lib/games";
import { getBoostCounts, getMemberBoostDay } from "@/lib/boosts/queries";
import { getMember } from "@/lib/supabase/server";
import { AUTH_ENABLED } from "@/lib/supabase/env";
import { BOOST_WINDOW_DAYS, FREE_BOOSTS_PER_DAY } from "@/lib/boosts/config";
import { discordId, getMembership } from "@/lib/boosts/membership";
import { BoostButton } from "./boost-button";

/** Boost total and the Boost button for a server page. Reads cookies: keep it in Suspense. */
export async function BoostPanel({ game, id }: { game: GameId; id: string }) {
  await connection();
  const [counts, user] = await Promise.all([getBoostCounts(game), getMember()]);
  const day = user ? await getMemberBoostDay(user.id, game, id) : null;
  const discord = user ? discordId(user) : null;
  // Only a definite "no" shows the join prompt; the boost action checks again either way.
  const needsDiscord = discord ? (await getMembership(discord)) === "not_member" : false;
  return (
    <BoostButton
      key={`${game}/${id}`}
      game={game}
      id={id}
      count={counts[id] ?? 0}
      signedIn={Boolean(user)}
      needsDiscord={needsDiscord}
      enabled={AUTH_ENABLED}
      left={day?.left ?? FREE_BOOSTS_PER_DAY}
      givenToday={day?.onThisServer ?? 0}
      windowDays={BOOST_WINDOW_DAYS}
    />
  );
}

export function BoostPanelFallback() {
  return <div className="h-[132px] animate-pulse rounded-xl border border-border bg-surface" />;
}
