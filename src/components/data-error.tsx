export function DataError({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-6 text-center">
      <p className="font-medium">The Cfx.re server list didn&apos;t answer just now.</p>
      <p className="mt-1 text-sm text-muted">Refresh in a minute and it should be back.</p>
      <p className="mt-3 font-mono text-xs text-muted/70">{message}</p>
    </div>
  );
}

export function ListSkeleton({ rows = 10 }: { rows?: number }) {
  return (
    <div className="flex flex-col gap-2" aria-busy="true">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-16 animate-pulse rounded-xl bg-surface" />
      ))}
    </div>
  );
}
