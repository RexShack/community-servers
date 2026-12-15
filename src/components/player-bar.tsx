import { formatNumber } from "@/lib/format";

export function PlayerBar({ players, max, color }: { players: number; max: number; color: string }) {
  const pct = max > 0 ? Math.min(100, Math.round((players / max) * 100)) : 0;
  return (
    <div className="w-full">
      <div className="flex items-baseline justify-end gap-1 font-display text-sm tabular-nums">
        <span className="font-bold text-foreground">{formatNumber(players)}</span>
        <span className="text-subtle">/ {max > 0 ? formatNumber(max) : "?"}</span>
      </div>
      <div className="mt-1.5 h-1.5 w-full overflow-hidden bg-surface-3 [mask-image:repeating-linear-gradient(90deg,#000_0_8px,transparent_8px_10px)]">
        {/* Cut into segments, like a game's health bar. */}
        <div className="h-full" style={{ width: `${pct}%`, background: color }} />
      </div>
    </div>
  );
}
