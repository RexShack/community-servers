import { getRankings } from "@/lib/servers";
import { isGameId } from "@/lib/games";

export async function GET(request: Request) {
  const game = new URL(request.url).searchParams.get("game") ?? "";
  const data = await getRankings();
  if (game && isGameId(game)) {
    return Response.json({
      game,
      totals: data.totals[game],
      servers: data.servers[game],
      fetchedAt: data.fetchedAt,
      error: data.error,
    });
  }
  return Response.json(data);
}
