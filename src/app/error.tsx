"use client";

/** Shown when a page fails to render, for example if the database is unreachable on an admin page. */
export default function ErrorPage({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <div className="mx-auto max-w-xl px-4 py-28 text-center">
      <h1 className="text-3xl font-bold">Something went wrong</h1>
      <p className="mt-3 text-muted">This is usually temporary. Try again in a moment.</p>
      <button onClick={() => retry()} className="shard btn-primary mt-8 px-5 py-3 text-sm">
        Try again
      </button>
    </div>
  );
}
