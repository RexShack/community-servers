/** A 1 to 5 star rating, rounded to whole stars. */
export function Stars({ rating, className = "text-sm" }: { rating: number; className?: string }) {
  const full = Math.round(rating);
  return (
    <span role="img" aria-label={`${Number(rating.toFixed(1))} out of 5 stars`} className={`whitespace-nowrap tracking-wide ${className}`}>
      <span className="text-[#fbbf24]">{"★".repeat(full)}</span>
      <span className="text-surface-3">{"★".repeat(5 - full)}</span>
    </span>
  );
}
