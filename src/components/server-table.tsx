"use client";

import { useDeferredValue, useMemo, useState } from "react";
import type { ServerSummary } from "@/lib/servers";
import { ServerRow } from "./server-row";

type Sort = "players" | "fill" | "boosts";
const PAGE = 50;

function langOf(locale: string) {
  return locale.split(/[-_]/)[0]?.toLowerCase() ?? "";
}

const displayNames = new Intl.DisplayNames(["en"], { type: "language" });
function langName(code: string) {
  try {
    return displayNames.of(code) ?? code;
  } catch {
    return code;
  }
}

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
      .slice(0, 14)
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
          s.gametype.toLowerCase().includes(q),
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

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setLimit(PAGE);
          }}
          placeholder="Search servers, tags or game modes…"
          className="w-full flex-1 rounded-lg border border-border bg-surface px-4 py-2.5 text-sm outline-none placeholder:text-muted focus:border-accent"
        />
        {languages.length > 1 && (
          <select
            value={lang}
            onChange={(e) => {
              setLang(e.target.value);
              setLimit(PAGE);
            }}
            aria-label="Language"
            className="shrink-0 rounded-lg border border-border bg-surface px-3 py-2.5 text-sm outline-none focus:border-accent"
          >
            <option value="">All languages</option>
            {languages.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label} ({l.n})
              </option>
            ))}
          </select>
        )}
        <div className="flex shrink-0 gap-1 rounded-lg border border-border bg-surface p-1 text-sm">
          {(
            [
              ["players", "Players"],
              ["fill", "Fullest"],
              ["boosts", "Boosts"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              onClick={() => setSort(value)}
              className={`rounded-md px-3 py-1.5 ${sort === value ? "bg-surface-2 text-foreground" : "text-muted hover:text-foreground"}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {topTags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {topTags.map((t) => (
            <button
              key={t}
              onClick={() => {
                setTag(tag === t ? null : t);
                setLimit(PAGE);
              }}
              className={`rounded-full border px-2.5 py-1 text-xs transition ${
                tag === t
                  ? "border-accent bg-accent/15 text-foreground"
                  : "border-border text-muted hover:border-muted hover:text-foreground"
              }`}
            >
              #{t}
            </button>
          ))}
        </div>
      )}

      <p className="mt-4 px-3 text-xs text-muted">
        {filtered.length === servers.length
          ? `Showing the top ${servers.length} servers by players online`
          : `${filtered.length} of ${servers.length} servers match`}
      </p>

      {filtered.length === 0 ? (
        <p className="py-16 text-center text-muted">No servers match that search.</p>
      ) : (
        <ol className="mt-2 flex flex-col">
          {filtered.slice(0, limit).map((s) => (
            <ServerRow key={s.id} server={s} />
          ))}
        </ol>
      )}

      {filtered.length > limit && (
        <div className="mt-6 text-center">
          <button
            onClick={() => setLimit(limit + PAGE)}
            className="rounded-lg border border-border bg-surface px-5 py-2 text-sm hover:border-muted"
          >
            Show more
          </button>
        </div>
      )}
    </div>
  );
}
