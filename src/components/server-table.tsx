"use client";

import { useDeferredValue, useMemo, useState } from "react";
import type { ServerSummary } from "@/lib/servers";
import { langName, langOf } from "@/lib/format";
import { ServerRow, TableHeader } from "./server-row";

type Sort = "players" | "fill" | "boosts";
const PAGE = 50;

const SORTS: [Sort, string][] = [
  ["players", "Most players"],
  ["fill", "Fullest"],
  ["boosts", "Most boosted"],
];

export function ServerTable({ servers }: { servers: ServerSummary[] }) {
  const [query, setQuery] = useState("");
  const [tag, setTag] = useState<string | null>(null);
  const [lang, setLang] = useState("");
  const [sort, setSort] = useState<Sort>("players");
  const [limit, setLimit] = useState(PAGE);
  const q = useDeferredValue(query.trim().toLowerCase());

  const topTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of servers) for (const t of s.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
    return [...counts.entries()]
      .filter(([, n]) => n >= 3)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12)
      .map(([t]) => t);
  }, [servers]);

  const languages = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of servers) {
      const code = langOf(s.locale);
      if (code) counts.set(code, (counts.get(code) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([code, n]) => ({ code, n, label: langName(code) }));
  }, [servers]);

  const filtered = useMemo(() => {
    let list = servers;
    if (q) {
      list = list.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q) ||
          s.tags.some((t) => t.includes(q)) ||
          s.gametype.toLowerCase().includes(q) ||
          s.mapname.toLowerCase().includes(q),
      );
    }
    if (tag) list = list.filter((s) => s.tags.includes(tag));
    if (lang) list = list.filter((s) => langOf(s.locale) === lang);
    if (sort === "fill") {
      const fill = (s: ServerSummary) => (s.maxPlayers > 0 ? s.players / s.maxPlayers : 0);
      list = [...list].sort((a, b) => fill(b) - fill(a) || b.players - a.players);
    } else if (sort === "boosts") {
      list = [...list].sort((a, b) => b.boosts - a.boosts || b.players - a.players);
    }
    return list;
  }, [servers, q, tag, lang, sort]);

  const reset = () => setLimit(PAGE);
  const hasFilters = Boolean(q || tag || lang);

  return (
    <div>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <svg viewBox="0 0 20 20" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" aria-hidden="true">
            <path fill="currentColor" d="M8.5 3a5.5 5.5 0 0 1 4.38 8.83l3.65 3.64a.75.75 0 1 1-1.06 1.06l-3.64-3.65A5.5 5.5 0 1 1 8.5 3Zm0 1.5a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z" />
          </svg>
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              reset();
            }}
            placeholder="Search by name, tag, map or game mode"
            className="h-10 w-full rounded-lg border border-border bg-surface pl-9 pr-3 text-sm outline-none transition placeholder:text-subtle focus:border-border-strong focus:ring-2 focus:ring-accent/25"
          />
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          {languages.length > 1 && (
            <select
              value={lang}
              onChange={(e) => {
                setLang(e.target.value);
                reset();
              }}
              aria-label="Language"
              className="h-10 w-full min-w-0 rounded-lg border border-border bg-surface px-3 text-sm outline-none focus:border-border-strong sm:flex-1 lg:w-48 lg:flex-none"
            >
              <option value="">All languages</option>
              {languages.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label} ({l.n})
                </option>
              ))}
            </select>
          )}
          <div className="flex h-10 shrink-0 items-center gap-0.5 rounded-lg border border-border bg-surface p-1 text-sm [&>button]:flex-1 sm:[&>button]:flex-none">
            {SORTS.map(([value, label]) => (
              <button
                key={value}
                onClick={() => setSort(value)}
                className={`h-full whitespace-nowrap rounded-md px-3 transition-colors ${
                  sort === value ? "bg-surface-3 text-foreground" : "text-muted hover:text-foreground"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {topTags.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs text-subtle">Popular tags</span>
          {topTags.map((t) => (
            <button
              key={t}
              onClick={() => {
                setTag(tag === t ? null : t);
                reset();
              }}
              className={`rounded-md border px-2 py-1 text-xs transition-colors ${
                tag === t
                  ? "border-accent/60 bg-accent/10 text-foreground"
                  : "border-border bg-surface text-muted hover:border-border-strong hover:text-foreground"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      )}

      <div className="mt-5 overflow-hidden rounded-xl border border-border bg-surface">
        <div className="flex items-center justify-between border-b border-border px-4 py-3 text-sm">
          <span className="text-muted">
            {hasFilters ? (
              <>
                <span className="text-foreground">{filtered.length}</span> of {servers.length} servers
              </>
            ) : (
              <>Top <span className="text-foreground">{servers.length}</span> servers by {sort === "boosts" ? "member boosts" : sort === "fill" ? "how full they are" : "players online"}</>
            )}
          </span>
          {hasFilters && (
            <button
              onClick={() => {
                setQuery("");
                setTag(null);
                setLang("");
                reset();
              }}
              className="text-muted hover:text-foreground"
            >
              Clear filters
            </button>
          )}
        </div>
        <TableHeader />
        {filtered.length === 0 ? (
          <p className="py-16 text-center text-sm text-muted">No servers match those filters.</p>
        ) : (
          <ol>
            {filtered.slice(0, limit).map((s) => (
              <ServerRow key={s.id} server={s} />
            ))}
          </ol>
        )}
      </div>

      {filtered.length > limit && (
        <div className="mt-6 text-center">
          <button
            onClick={() => setLimit(limit + PAGE)}
            className="rounded-lg border border-border-strong bg-surface px-5 py-2 text-sm transition hover:bg-surface-2"
          >
            Show more ({filtered.length - limit} left)
          </button>
        </div>
      )}
    </div>
  );
}
