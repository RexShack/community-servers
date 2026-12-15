"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { GAMES, GAME_IDS } from "@/lib/games";

const LINKS = [{ href: "/", label: "Overview" }, ...GAME_IDS.map((id) => ({ href: `/${id}`, label: GAMES[id].name })), { href: "/rising", label: "Rising" }, { href: "/guide", label: "Guide" }];

export function SiteNav() {
  const pathname = usePathname();
  return (
    <div className="flex items-center gap-1 overflow-x-auto text-sm">
      {LINKS.map((l) => {
        const active = l.href === "/" ? pathname === "/" : pathname.startsWith(l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? "page" : undefined}
            className={`whitespace-nowrap border-b-2 px-2 py-1.5 font-display font-semibold transition-colors sm:px-3 ${
              active ? "border-accent-2 text-foreground" : "border-transparent text-muted hover:text-foreground"
            }`}
          >
            {l.label}
          </Link>
        );
      })}
    </div>
  );
}

export function SiteNavFallback() {
  return (
    <div className="flex items-center gap-1 overflow-x-auto text-sm">
      {LINKS.map((l) => (
        <Link key={l.href} href={l.href} className="whitespace-nowrap border-b-2 border-transparent px-2 py-1.5 font-display font-semibold text-muted hover:text-foreground sm:px-3">
          {l.label}
        </Link>
      ))}
    </div>
  );
}
