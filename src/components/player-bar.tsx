import { formatNumber } from "@/lib/format";

export function PlayerBar({ players, max, color }: { players: number; max: number; color: string }) {
  const pct = max > 0 ? Math.min(100, Math.round((players / max) * 100)) : 0;
  return (
    <div className="w-full">
      <div className="flex items-baseline justify-end gap-1 font-mono text-[13px] tabular-nums">
        <span className="font-medium text-foreground">{formatNumber(players)}</span>
        <span className="text-subtle">/ {max > 0 ? formatNumber(max) : "?"}</span>
      </div>
      <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-surface-3">
        <div className="h-full rounded-full" style={{ width: `${pct}%`, background: color }} />
      </div>
    </div>
  );
}
