"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** The header's sign-in button. Brings the visitor back to the page they were on. */
export function SignInLink() {
  const pathname = usePathname();
  const next = pathname === "/" || pathname === "/login" ? "" : `?next=${encodeURIComponent(pathname)}`;
  return (
    <Link href={`/login${next}`} prefetch={false} className="rounded-md border border-border-strong px-3 py-1.5 text-sm transition hover:bg-surface-2">
      Sign in
    </Link>
  );
}
