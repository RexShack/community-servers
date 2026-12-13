import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

// Access is checked in each page and action, not here: layouts don't re-run on every navigation.
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <Suspense fallback={<div className="h-72 animate-pulse rounded-xl border border-border bg-surface" />}>{children}</Suspense>
    </div>
  );
}
