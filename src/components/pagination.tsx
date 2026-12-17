import Link from "next/link";
import type { GameId } from "@/lib/games";
import { TOP_N } from "@/lib/providers/types";

/** Servers per page of the full ranking. Page 1 is /<game> itself. */
export const PAGE_SIZE = 50;
export const MAX_PAGE = Math.ceil(TOP_N / PAGE_SIZE);

export const pagePath = (game: GameId, page: number) => (page === 1 ? `/${game}` : `/${game}/page/${page}`);

/** Plain links, so search engines can reach every ranked server without pressing "Show more". */
export function Pagination({ game, current, total }: { game: GameId; current: number; total: number }) {
  const pages = Math.ceil(total / PAGE_SIZE);
  if (pages < 2) return null;
  return (
    <nav aria-label="Ranking pages" className="mt-8">
      <h2 className="text-sm font-semibold">Full ranking</h2>
      <ul className="mt-3 flex flex-wrap gap-2">
        {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
          <li key={n}>
            <Link
              href={pagePath(game, n)}
              aria-current={n === current ? "page" : undefined}
              className={`block rounded-md border px-3 py-1.5 text-sm tabular-nums transition ${
                n === current
                  ? "border-accent/60 bg-accent/10 text-foreground"
                  : "border-border bg-surface text-muted hover:border-border-strong hover:text-foreground"
              }`}
            >
              {(n - 1) * PAGE_SIZE + 1}–{Math.min(n * PAGE_SIZE, total)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
