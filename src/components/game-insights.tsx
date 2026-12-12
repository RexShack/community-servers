import Link from "next/link";
import { connection } from "next/server";
import { getRanking } from "@/lib/servers";
import { getGameHistory, getTrending } from "@/lib/stats/queries";
import { GAMES, type GameId } from "@/lib/games";
import { formatNumber } from "@/lib/format";
import { HistoryChart } from "./history-chart";
import { ServerIcon } from "./server-icon";

/** Players-over-time for the whole game, and the servers growing fastest. Hidden without history. */
export async function GameInsights({ game }: { game: GameId }) {
  // History is read per request, never while prerendering at build time.
  await connection();
  const [history, trending, ranking] = await Promise.all([getGameHistory(game), getTrending(game), getRanking(game)]);
  const g = GAMES[game];
  const byId = new Map(ranking.servers.map((s) => [s.id, s]));
  const rising = (trending?.servers ?? []).filter((t) => byId.has(t.id)).slice(0, 5);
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
            <p className="mt-0.5 text-xs text-subtle">Biggest growth in average players, last {trending!.window} vs the {trending!.window} before</p>
          </header>
          <ol>
            {rising.map((t) => {
              const s = byId.get(t.id)!;
              return (
                <li key={t.id} className="border-b border-border last:border-b-0">
                  <Link href={`/${game}/${t.id}`} className="group flex items-center gap-3 px-5 py-2.5 transition-colors hover:bg-surface-2">
                    <ServerIcon src={s.icon} name={s.name} size={32} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium group-hover:text-white">{s.name}</span>
                      <span className="block font-mono text-[11px] text-subtle">
                        avg {formatNumber(Math.round(t.avgBefore))} → {formatNumber(Math.round(t.avgNow))} · #{s.rank}
                      </span>
                    </span>
                    <span className="shrink-0 font-mono text-xs font-medium text-live">+{Math.round(t.change * 100)}%</span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </section>
      )}
    </div>
  );
}
