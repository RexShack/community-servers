import { GAMES, GAME_IDS } from "@/lib/games";
import { OG_CONTENT_TYPE, OG_SIZE, ogImage } from "@/lib/og";

export const alt = "GGShard: live rankings of community game servers";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return ogImage({
    eyebrow: "Live rankings",
    title: "The most played community servers",
    subtitle: GAME_IDS.map((id) => GAMES[id].name).join(" · "),
  });
}
