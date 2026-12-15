// The landing pages behind /<game>/servers/<category>: by language, framework, play style and
// whitelist. They are real pages (not client-side filters) so search engines can index them.
import type { GameId } from "./games";
import { GAMES } from "./games";
import { langName, langOf } from "./format";
import { FRAMEWORKS, STYLES } from "./server-meta";
import type { ServerSummary } from "./types";

/** A list needs at least this many servers to be indexed or put in the sitemap. */
export const MIN_INDEXED = 5;

export type Category = {
  slug: string;
  /** "English", "RSG", "Roleplay"… */
  label: string;
  kind: "language" | "framework" | "style" | "access";
  /** Page heading, e.g. "English RedM servers". */
  title: string;
  description: string;
  match: (s: ServerSummary) => boolean;
};

const LANGUAGES = ["en", "de", "es", "fr", "pt", "ru", "pl", "tr", "it", "nl"];

export function categoriesFor(game: GameId): Category[] {
  const g = GAMES[game];
  const live = `ranked live by players online, with player counts, tags and a one-click join.`;
  const list: Category[] = [];
  for (const code of LANGUAGES) {
    const label = langName(code);
    list.push({
      slug: label.toLowerCase(),
      label,
      kind: "language",
      title: `${label} ${g.name} servers`,
      description: `The most popular ${label}-language ${g.name} (${g.title}) servers right now, ${live}`,
      match: (s) => langOf(s.locale) === code,
    });
  }
  for (const f of FRAMEWORKS.filter((f) => f.games.includes(game))) {
    list.push({
      slug: f.id,
      label: f.label,
      kind: "framework",
      title: `${f.label} ${g.name} servers`,
      description: `${g.name} (${g.title}) servers running the ${f.label} framework, ${live}`,
      match: (s) => s.framework === f.id,
    });
  }
  for (const st of STYLES) {
    list.push({
      slug: st.slug,
      label: st.label,
      kind: "style",
      title: `${st.label} ${g.name} servers`,
      description: `The best ${st.label.toLowerCase()} ${g.name} (${g.title}) servers right now, ${live}`,
      match: (s) => Boolean(s.styles?.includes(st.id)),
    });
  }
  list.push(
    {
      slug: "open",
      label: "Open",
      kind: "access",
      title: `Open ${g.name} servers (no whitelist)`,
      description: `${g.name} (${g.title}) servers you can join straight away, with no whitelist application, ${live}`,
      match: (s) => s.whitelist === false,
    },
    {
      slug: "whitelisted",
      label: "Whitelisted",
      kind: "access",
      title: `Whitelisted ${g.name} servers`,
      description: `Whitelisted ${g.name} (${g.title}) servers, usually serious roleplay communities with an application, ${live}`,
      match: (s) => s.whitelist === true,
    },
  );
  return list;
}

export function findCategory(game: GameId, slug: string) {
  return categoriesFor(game).find((c) => c.slug === slug);
}
