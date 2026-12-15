import { getRanking, getServer } from "@/lib/servers";
import { GAMES, isGameId } from "@/lib/games";
import { formatNumber } from "@/lib/format";
import { OG_CONTENT_TYPE, OG_SIZE, fitTitle, iconDataUrl, ogImage } from "@/lib/og";

export const alt = "Community server card: players online and rank";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function Image({ params }: { params: Promise<{ game: string; id: string }> }) {
  const { game, id } = await params;
  if (!isGameId(game)) return ogImage({ eyebrow: "Live rankings", title: "Server not found" });
  const g = GAMES[game];
  const [server, ranking] = await Promise.all([getServer(game, decodeURIComponent(id)), getRanking(game)]);
  if (!server) return ogImage({ eyebrow: g.name, title: "Server not found", accent: g.accent });
  const rank = ranking.servers.find((s) => s.id === server.id)?.rank;
  const icon = await iconDataUrl(server.icon);
  const letter = (server.name.match(/[a-z0-9]/i)?.[0] ?? "?").toUpperCase();
  return ogImage({
    eyebrow: `${g.name} server`,
    title: fitTitle(server.name),
    subtitle: g.title,
    accent: g.accent,
    icon,
    letter,
    stats: [
      { label: "Players online", value: server.maxPlayers ? `${formatNumber(server.players)} / ${formatNumber(server.maxPlayers)}` : formatNumber(server.players) },
      ...(rank ? [{ label: `${g.name} rank`, value: `#${rank}` }] : []),
    ],
  });
}
