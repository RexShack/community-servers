"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { GAMES, GAME_IDS } from "@/lib/games";

const LINKS = [{ href: "/", label: "Overview" }, ...GAME_IDS.map((id) => ({ href: `/${id}`, label: GAMES[id].name }))];

export function SiteNav() {
  const pathname = usePathname();
  return (
    <div className="flex items-center gap-1 text-sm">
      {LINKS.map((l) => {
        const active = l.href === "/" ? pathname === "/" : pathname.startsWith(l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            className={`rounded-md px-3 py-1.5 transition-colors ${
              active ? "bg-surface-3 text-foreground" : "text-muted hover:text-foreground"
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
    <div className="flex items-center gap-1 text-sm">
      {LINKS.map((l) => (
        <Link key={l.href} href={l.href} className="rounded-md px-3 py-1.5 text-muted hover:text-foreground">
          {l.label}
        </Link>
      ))}
    </div>
  );
}
