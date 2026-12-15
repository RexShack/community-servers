import Link from "next/link";
import type { ServerSummary } from "@/lib/servers";
import type { Trending } from "@/lib/stats/queries";
import { formatNumber } from "@/lib/format";
import { ServerIcon } from "./server-icon";

export type TrendingRow = Trending & { server: ServerSummary };

/** Trending servers that are still in the live ranking, fastest growing first. */
export function trendingRows(trending: Trending[] | undefined, servers: ServerSummary[], limit: number): TrendingRow[] {
  const byId = new Map(servers.map((s) => [s.id, s]));
  return (trending ?? [])
    .flatMap((t) => {
      const server = byId.get(t.id);
      return server ? [{ ...t, server }] : [];
    })
    .slice(0, limit);
}

export function TrendUp({ className = "h-3 w-3" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
      <path fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" d="M2 11.5 6 7.5l2.5 2.5L14 4.5M10 4.5h4v4" />
    </svg>
  );
}

export function TrendingList({ rows }: { rows: TrendingRow[] }) {
  return (
    <ol>
      {rows.map((t) => (
        <li key={t.id} className="border-b border-border last:border-b-0">
          <Link href={`/${t.server.game}/${t.id}`} className="row-hover group flex items-center gap-3 px-5 py-2.5 transition-colors hover:bg-surface-2">
            <ServerIcon src={t.server.icon} name={t.server.name} size={32} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium group-hover:text-white">{t.server.name}</span>
              <span className="block font-mono text-[11px] text-subtle">
                avg {formatNumber(Math.round(t.avgBefore))} → {formatNumber(Math.round(t.avgNow))} · #{t.server.rank}
              </span>
            </span>
            <span className="inline-flex shrink-0 items-center gap-1 font-mono text-xs font-medium text-live">
              <TrendUp />+{Math.round(t.change * 100)}%
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
