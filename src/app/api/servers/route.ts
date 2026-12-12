import { getAllRankings, getRanking } from "@/lib/servers";
import { GAME_IDS, isGameId } from "@/lib/games";
import { withBoosts } from "@/lib/boosts/queries";

export async function GET(request: Request) {
  const game = new URL(request.url).searchParams.get("game") ?? "";
  if (game) {
    if (!isGameId(game)) {
      return Response.json({ error: `Unknown game. Use one of: ${GAME_IDS.join(", ")}` }, { status: 400 });
    }
    const ranking = await getRanking(game);
    return Response.json({ ...ranking, servers: await withBoosts(game, ranking.servers) });
  }
  const all = await getAllRankings();
  const servers = await Promise.all(GAME_IDS.map((g) => withBoosts(g, all[g].servers)));
  return Response.json({
    games: GAME_IDS,
    servers: Object.fromEntries(GAME_IDS.map((g, i) => [g, servers[i]])),
    totals: Object.fromEntries(GAME_IDS.map((g) => [g, all[g].totals])),
    errors: Object.fromEntries(GAME_IDS.map((g) => [g, all[g].error])),
  });
}
