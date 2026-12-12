import { getAllRankings, getRanking } from "@/lib/servers";
import { GAME_IDS, isGameId } from "@/lib/games";

export async function GET(request: Request) {
  const game = new URL(request.url).searchParams.get("game") ?? "";
  if (game) {
    if (!isGameId(game)) {
      return Response.json({ error: `Unknown game. Use one of: ${GAME_IDS.join(", ")}` }, { status: 400 });
    }
    return Response.json(await getRanking(game));
  }
  const all = await getAllRankings();
  return Response.json({
    games: GAME_IDS,
    servers: Object.fromEntries(GAME_IDS.map((g) => [g, all[g].servers])),
    totals: Object.fromEntries(GAME_IDS.map((g) => [g, all[g].totals])),
    errors: Object.fromEntries(GAME_IDS.map((g) => [g, all[g].error])),
  });
}
