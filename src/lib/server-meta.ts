// What a server runs and how it plays. Read from its tags, name and description, and overridden
// by the owner on a claimed page. Client-safe: the filters and landing pages share this list.
import type { GameId } from "./games";

export type Option = { id: string; label: string };

export type FrameworkDef = Option & { games: GameId[]; pattern: RegExp };
export type StyleDef = Option & { slug: string; pattern: RegExp };

export const FRAMEWORKS: FrameworkDef[] = [
  { id: "rsg", label: "RSG", games: ["redm"], pattern: /\brsg(?:[-_ ]?core)?\b/i },
  { id: "vorp", label: "VORP", games: ["redm"], pattern: /\bvorp(?:[-_ ]?core)?\b/i },
  { id: "redemrp", label: "RedEM:RP", games: ["redm"], pattern: /\bredem(?:[-_: ]?rp)?\b/i },
  { id: "qbr", label: "QBR", games: ["redm"], pattern: /\bqbr(?:[-_ ]?core)?\b/i },
  { id: "qbcore", label: "QBCore", games: ["fivem"], pattern: /\bqb[-_ ]?core\b/i },
  { id: "qbox", label: "Qbox", games: ["fivem"], pattern: /\bqbox\b|\bqbx\b/i },
  { id: "esx", label: "ESX", games: ["fivem"], pattern: /\besx\b/i },
  { id: "vrp", label: "vRP", games: ["fivem"], pattern: /\bvrp\b/i },
];

export const STYLES: StyleDef[] = [
  { id: "roleplay", slug: "roleplay", label: "Roleplay", pattern: /\b(?:role[-\s]?play(?:ing)?|rp|serious[-\s]?rp|semi[-\s]?rp)\b/i },
  { id: "pvp", slug: "pvp", label: "PvP", pattern: /\bpvp\b|\bdeathmatch\b|\bgunfight\b/i },
  { id: "pve", slug: "pve", label: "PvE", pattern: /\bpve\b/i },
  { id: "freeroam", slug: "free-roam", label: "Free roam", pattern: /\bfree[-\s]?roam\b|\bsandbox\b/i },
  { id: "racing", slug: "racing", label: "Racing and drift", pattern: /\b(?:racing|drift(?:ing)?|street[-\s]?race)\b/i },
];

const NO_WHITELIST = /\b(?:no|non|without|not)[-\s]?whitelist(?:ed)?\b|\bopen\s+(?:to\s+all|whitelist)\b/i;
const WHITELIST = /\bwhitelist(?:ed)?\b|\bapplication[-\s]?(?:only|based)\b/i;

export type Inferred = { framework?: string; styles: string[]; whitelist?: boolean };

/** Best guess from what the server publishes. Owners can correct it on a claimed page. */
export function inferMeta(game: GameId, s: { name: string; description: string; tags: string[]; gametype: string }): Inferred {
  const text = `${s.tags.join(" ")} ${s.name} ${s.description} ${s.gametype}`;
  const framework = FRAMEWORKS.find((f) => f.games.includes(game) && f.pattern.test(text))?.id;
  const styles = STYLES.filter((st) => st.pattern.test(text)).map((st) => st.id);
  const whitelist = NO_WHITELIST.test(text) ? false : WHITELIST.test(text) ? true : undefined;
  return { framework, styles, whitelist };
}

export const frameworkLabel = (id: string | undefined) => FRAMEWORKS.find((f) => f.id === id)?.label ?? "";
export const styleLabel = (id: string) => STYLES.find((s) => s.id === id)?.label ?? id;
