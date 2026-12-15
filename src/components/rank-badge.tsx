export function RankBadge({ rank }: { rank: number }) {
  const top =
    rank === 1
      ? "bg-[#f5c542] text-[#1c1400]"
      : rank === 2
        ? "bg-[#cfd8ea] text-[#111627]"
        : rank === 3
          ? "bg-[#dd945a] text-[#1f0f02]"
          : "";
  return (
    <span
      className={`inline-flex h-7 min-w-7 items-center justify-center px-1.5 font-display text-sm tabular-nums [--cut:7px] ${
        top ? `shard ${top} font-bold` : "font-semibold text-muted"
      }`}
    >
      {rank}
    </span>
  );
}
