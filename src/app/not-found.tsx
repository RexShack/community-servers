import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-28 text-center">
      <p className="font-mono text-sm text-muted">404</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">Server not found</h1>
      <p className="mt-3 text-muted">It may be offline right now, or the join code is wrong.</p>
      <Link
        href="/"
        className="mt-8 inline-block rounded-lg bg-foreground px-4 py-2.5 text-sm font-medium text-background hover:bg-white"
      >
        Back to rankings
      </Link>
    </div>
  );
}
