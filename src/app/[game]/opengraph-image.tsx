import { GAMES, GAME_IDS, isGameId } from "@/lib/games";
import { OG_CONTENT_TYPE, OG_SIZE, ogImage } from "@/lib/og";

export const alt = "Top community servers, ranked by players online";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export function generateStaticParams() {
  return GAME_IDS.map((game) => ({ game }));
}

// Static per game: live numbers would be stale in link previews anyway.
export default async function Image({ params }: { params: Promise<{ game: string }> }) {
  const { game } = await params;
  const g = isGameId(game) ? GAMES[game] : null;
  return ogImage({
    eyebrow: g ? g.name : "Live rankings",
    title: g ? `Top ${g.name} servers` : "Top community servers",
    subtitle: g ? `${g.title !== g.name ? `${g.title} · ` : ""}ranked live by players online` : undefined,
    accent: g?.accent,
  });
}
