import { connection } from "next/server";
import { getServerStats } from "@/lib/stats/queries";
import { GAMES, type GameId } from "@/lib/games";
import { formatNumber } from "@/lib/format";
import { TOP_N } from "@/lib/servers";
import { HistoryChart, PeakHours, type ChartRange } from "./history-chart";
import { LocalTime } from "./local-time";

const HOUR = 3_600_000;

/** History, peaks, uptime and rank trend for one server, from the 15-minute snapshots. */
export async function ServerHistory({ game, id, rank }: { game: GameId; id: string; rank: number | undefined }) {
  // History is read per request, never while prerendering at build time.
  await connection();
  const stats = await getServerStats(game, id);
  const g = GAMES[game];

  if (!stats || stats.day.length < 2) {
    return (
      <section className="mt-6 rounded-xl border border-dashed border-border-strong bg-surface/50 px-5 py-4 text-sm text-muted">
        <span className="font-medium text-foreground">History</span>
        {" · "}
        {stats
          ? "We started tracking this server a few minutes ago. Charts, peaks and uptime appear here after the next few snapshots."
          : `We record player counts every 15 minutes for servers that reach the ${g.name} top ${TOP_N}. This one isn’t tracked yet.`}
      </section>
    );
  }

  const s = stats.summary;
  const ranges: ChartRange[] = [
    { key: "24h", label: "24 hours", points: stats.day, stepMs: HOUR / 4, span: "hour" },
    { key: "7d", label: "7 days", points: stats.week, stepMs: HOUR, span: "day" },
    { key: "30d", label: "30 days", points: stats.month, stepMs: 24 * HOUR, span: "day" },
  ];
  // Compare today's live rank with a week ago, or with yesterday while history is shorter than that.
  const then = s.rankWeekAgo ? { rank: s.rankWeekAgo, when: "a week ago" } : s.rankDayAgo ? { rank: s.rankDayAgo, when: "yesterday" } : null;
  const climbed = rank && then ? then.rank - rank : null;
  const hasWeek = stats.week.length >= 24;
  const window = hasWeek ? "7 days" : "so far";

  return (
    <section className="mt-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-2xl font-bold">History</h2>
        <p className="text-xs text-subtle">
          Sampled every 15 minutes · tracked since <LocalTime iso={stats.trackedSince} />
        </p>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border md:grid-cols-4">
        <Tile
          label={`Peak players (${window})`}
          value={s.peak7d !== null ? formatNumber(s.peak7d) : "—"}
          hint={s.peakAt ? <LocalTime iso={s.peakAt} withDay /> : undefined}
        />
        <Tile
          label={`Average players (${window})`}
          value={s.avg7d !== null ? formatNumber(Math.round(s.avg7d)) : "—"}
          hint="While online"
        />
        <Tile
          label={`Uptime (${window})`}
          value={s.uptime7d !== null ? `${(s.uptime7d * 100).toFixed(s.uptime7d > 0.999 || s.uptime7d < 0.9 ? 0 : 1)}%` : "—"}
          hint="Listed in the public server list"
        />
        <Tile
          label="Rank trend"
          value={
            climbed === null ? (s.bestRank30d ? `Best #${s.bestRank30d}` : "—") : climbed === 0 ? "Steady" : `${climbed > 0 ? "▲" : "▼"} ${Math.abs(climbed)}`
          }
          tone={climbed ? (climbed > 0 ? "up" : "down") : undefined}
          hint={
            climbed !== null
              ? `#${then!.rank} ${then!.when}${s.bestRank30d ? ` · best #${s.bestRank30d}` : ""}`
              : s.bestRank30d
                ? "Best rank in the last 30 days"
                : `Outside the top ${TOP_N}`
          }
        />
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-3">
        <div className="rounded-xl border border-border bg-surface p-5 md:col-span-2">
          <h3 className="mb-3 text-sm font-semibold">Players over time</h3>
          <HistoryChart ranges={ranges} color={g.accent} />
        </div>
        <div className="rounded-xl border border-border bg-surface p-5">
          <h3 className="text-sm font-semibold">Peak times</h3>
          <p className="mb-4 mt-0.5 text-xs text-subtle">Average players by hour of day</p>
          <PeakHours byHourUtc={stats.byHour} color={g.accent} />
        </div>
      </div>
    </section>
  );
}

function Tile({ label, value, hint, tone }: { label: string; value: string; hint?: React.ReactNode; tone?: "up" | "down" }) {
  return (
    <div className="bg-surface px-5 py-4">
      <p className="text-xs text-muted">{label}</p>
      <p
        className={`mt-1 font-display text-3xl font-bold tabular-nums ${tone === "up" ? "text-live" : tone === "down" ? "text-[#f87171]" : ""}`}
      >
        {value}
      </p>
      {hint && <p className="mt-0.5 truncate text-xs text-subtle">{hint}</p>}
    </div>
  );
}
