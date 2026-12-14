import { discordId, isKnownMember } from "@/lib/boosts/membership";
import { DISCORD_URL } from "@/lib/site";
import { getMember } from "@/lib/supabase/server";
import { DiscordIcon } from "./discord-icon";

export function DiscordButton() {
  return (
    <a
      href={DISCORD_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Join our Discord"
      className="shard flex items-center gap-2 bg-[#5865F2] px-2.5 py-2 font-display text-sm font-semibold text-white transition hover:bg-[#4752c4] [--cut:8px] xl:px-4"
    >
      <DiscordIcon className="h-5 w-5" />
      <span className="hidden xl:inline">Join our Discord</span>
    </a>
  );
}

/** The join button, left out for signed-in members of our Discord. Reads cookies: keep it in Suspense. */
export async function HeaderDiscordButton() {
  const user = await getMember();
  const id = user ? discordId(user) : null;
  if (id && (await isKnownMember(id))) return null;
  return <DiscordButton />;
}
