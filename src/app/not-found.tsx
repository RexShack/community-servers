import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="font-display text-4xl">Nothing out here</h1>
      <p className="mt-3 text-muted">That server is offline or doesn&apos;t exist.</p>
      <Link href="/" className="mt-6 inline-block rounded-lg bg-accent px-5 py-2.5 font-medium text-black">
        Back to the rankings
      </Link>
    </div>
  );
}
