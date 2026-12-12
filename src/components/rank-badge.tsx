export function RankBadge({ rank }: { rank: number }) {
  const top =
    rank === 1
      ? "bg-[#f5c542]/12 text-[#f5c542] ring-[#f5c542]/30"
      : rank === 2
        ? "bg-[#c9d1d9]/10 text-[#c9d1d9] ring-[#c9d1d9]/25"
        : rank === 3
          ? "bg-[#d08b52]/12 text-[#d08b52] ring-[#d08b52]/30"
          : "";
  return (
    <span
      className={`inline-flex h-7 min-w-7 items-center justify-center rounded-md px-1.5 font-mono text-xs tabular-nums ${
        top ? `ring-1 ring-inset ${top} font-semibold` : "text-muted"
      }`}
    >
      {rank}
    </span>
  );
}
