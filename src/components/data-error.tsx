export function DataError({ source, message }: { source: string; message: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface px-6 py-10 text-center">
      <p className="font-medium">The {source} server list didn&apos;t respond.</p>
      <p className="mt-1 text-sm text-muted">This usually clears up within a minute. Try refreshing shortly.</p>
      <p className="mt-4 font-mono text-xs text-subtle">{message}</p>
    </div>
  );
}

export function ListSkeleton({ rows = 10 }: { rows?: number }) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-surface" aria-busy="true">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3 border-b border-border px-4 py-3 last:border-b-0">
          <div className="h-7 w-7 rounded-md bg-surface-3" />
          <div className="h-10 w-10 rounded-lg bg-surface-3" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-1/3 animate-pulse rounded bg-surface-3" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-surface-2" />
          </div>
          <div className="h-3 w-20 animate-pulse rounded bg-surface-3" />
        </div>
      ))}
    </div>
  );
}
