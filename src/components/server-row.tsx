import Link from "next/link";
import type { ServerSummary } from "@/lib/servers";
import { GAMES } from "@/lib/games";
import { ServerIcon } from "./server-icon";
import { PlayerBar } from "./player-bar";

export function ServerRow({ server, compact = false }: { server: ServerSummary; compact?: boolean }) {
  const game = GAMES[server.game];
  const medal = server.rank === 1 ? "#f5c542" : server.rank === 2 ? "#cfd4da" : server.rank === 3 ? "#cd7f32" : undefined;
  return (
    <li>
      <Link
        href={`/server/${server.id}`}
        className="group flex items-center gap-3 rounded-xl border border-transparent px-3 py-3 transition hover:border-border hover:bg-surface sm:gap-4"
      >
        <span
          className="w-8 shrink-0 text-center font-mono text-sm tabular-nums text-muted sm:w-10 sm:text-base"
          style={medal ? { color: medal, fontWeight: 700 } : undefined}
        >
          {server.rank}
        </span>
        <ServerIcon src={server.icon} name={server.name} size={compact ? 36 : 44} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium group-hover:text-white">{server.name}</p>
          {!compact && (server.description || server.tags.length > 0) && (
            <p className="mt-0.5 truncate text-sm text-muted">
              {server.description || server.tags.map((t) => `#${t}`).join(" ")}
            </p>
          )}
          {!compact && server.tags.length > 0 && server.description && (
            <div className="mt-1.5 hidden flex-wrap gap-1 sm:flex">
              {server.tags.slice(0, 5).map((t) => (
                <span key={t} className="rounded bg-surface-2 px-1.5 py-0.5 text-[11px] text-muted">
                  {t}
                </span>
              ))}
            </div>
          )}
        </div>
        {!compact && server.boosts > 0 && (
          <span className="hidden shrink-0 text-xs text-muted md:block" title="Cfx.re boosts">
            ▲ {server.boosts}
          </span>
        )}
        <div className={compact ? "w-24 shrink-0" : "w-28 shrink-0 sm:w-36"}>
          <PlayerBar players={server.players} max={server.maxPlayers} color={game.accent} />
        </div>
      </Link>
    </li>
  );
}
