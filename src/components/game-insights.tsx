import { connection } from "next/server";
import { getRanking } from "@/lib/servers";
import { getGameHistory, getTrending } from "@/lib/stats/queries";
import { GAMES, type GameId } from "@/lib/games";
import { HistoryChart } from "./history-chart";
import { TrendingList, trendingRows } from "./trending-list";

/** Players-over-time for the whole game, and the servers growing fastest. Hidden without history. */
export async function GameInsights({ game }: { game: GameId }) {
  // History is read per request, never while prerendering at build time.
  await connection();
  const [history, trending, ranking] = await Promise.all([getGameHistory(game), getTrending(game), getRanking(game)]);
  const g = GAMES[game];
  const rising = trendingRows(trending?.servers, ranking.servers, 5);
  if (!history && rising.length === 0) return null;

  return (
    <div className="mb-8 grid gap-6 md:grid-cols-3">
      {history && (
        <section className={`rounded-xl border border-border bg-surface p-5 ${rising.length ? "md:col-span-2" : "md:col-span-3"}`}>
          <h2 className="text-sm font-semibold">{g.name} players, last 7 days</h2>
          <p className="mb-4 mt-0.5 text-xs text-subtle">Everyone online across all {g.name} servers, hourly average</p>
          <HistoryChart ranges={[{ key: "7d", label: "7 days", points: history, stepMs: 3_600_000, span: "day" }]} color={g.accent} />
        </section>
      )}
      {rising.length > 0 && (
        <section className={`overflow-hidden rounded-xl border border-border bg-surface ${history ? "" : "md:col-span-3"}`}>
          <header className="border-b border-border px-5 py-3.5">
            <h2 className="text-sm font-semibold">Trending</h2>
            <p className="mt-0.5 text-xs text-subtle">Fastest growing by average players, last {trending!.window} vs {trending!.versus}</p>
          </header>
          <TrendingList rows={rising} />
        </section>
      )}
    </div>
  );
}
