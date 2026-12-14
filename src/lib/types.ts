import type { GameId } from "./games";

/** One server in a ranking. Every provider maps its own data into this shape. */
export type ServerSummary = {
  /** Unique within its game and safe to put in a URL path. */
  id: string;
  rank: number;
  name: string;
  description: string;
  players: number;
  maxPlayers: number;
  gametype: string;
  mapname: string;
  tags: string[];
  /** BCP 47 locale such as "en-GB", or "" when the source has none. */
  locale: string;
  icon: string | null;
  /** Discord invite the server publishes, when the source has one (RedM and FiveM). */
  discord?: string | null;
  /** Picked out by an admin. */
  featured?: boolean;
  /** Member boosts in the last BOOST_WINDOW_DAYS days (0 until merged in by withBoosts). */
  boosts: number;
  /** Average member rating and how many reviews it's from. undefined = no reviews. */
  reviews?: { average: number; count: number };
  game: GameId;
  /**
   * Places gained (positive) or lost since about 24 hours ago, from the stats history. null = it
   * wasn't ranked then (new entry); undefined = no history to compare with.
   */
  rankChange?: number | null;
  /**
   * Set when the server is trending: growth in average players (0.4 = +40%) and its place in the
   * game's trending list (1 = fastest growing). undefined = not trending or no history.
   */
  trending?: { change: number; place: number };
};

export type GameRanking = {
  game: GameId;
  /** Top servers by players online, already ranked. */
  servers: ServerSummary[];
  totals: { servers: number; players: number };
  fetchedAt: string;
  error: string | null;
};

export type ServerDetail = ServerSummary & {
  banner: string | null;
  owner: { name: string; avatar: string | null; profile: string | null } | null;
  /** Named players only; empty when names are hidden or not published. ping is null when unknown. */
  playerList: { name: string; ping: number | null }[];
  /** Why the list is empty, shown in place of names. */
  playerListNote: string | null;
  /** Label/value rows for the Details card. */
  details: { label: string; value: string }[];
  /** The fourth stat tile (after players, capacity and rank). */
  highlight: { label: string; value: string; hint?: string } | null;
  /** Resources the server runs. */
  addons: { label: string; items: { name: string; href?: string }[] } | null;
  /** Primary "Connect" button, when the game has a launch link. */
  connect: { label: string; href: string } | null;
  /** Server address or join link, shown under the connect button. */
  address: { text: string; href?: string; copy?: boolean } | null;
  /** Short hint on how to join, when there's no one-click link. */
  joinHint: string | null;
  discord: string | null;
};

export function emptyRanking(game: GameId, error: string | null): GameRanking {
  return { game, servers: [], totals: { servers: 0, players: 0 }, fetchedAt: new Date().toISOString(), error };
}

/** Sort by players, then boosts, then name, keep the top `n`, and number them. */
export function rankServers(list: Omit<ServerSummary, "rank">[], n: number): ServerSummary[] {
  return list
    .sort((a, b) => b.players - a.players || b.boosts - a.boosts || a.name.localeCompare(b.name))
    .slice(0, n)
    .map((s, i) => ({ ...s, rank: i + 1 }));
}

const DISCORD = /(?<![\w.-])(?:https?:\/\/)?(?:www\.)?(?:discord\.gg|discord(?:app)?\.com\/invite)\/([\w-]{2,32})/i;

/**
 * The first Discord invite found in any of the texts, or null. The link is rebuilt from the invite
 * code alone, so nothing else a server owner typed ends up in it.
 */
export function discordUrl(...texts: (string | undefined | null)[]): string | null {
  for (const text of texts) {
    const code = DISCORD.exec(text ?? "")?.[1];
    if (code) return `https://discord.gg/${code}`;
  }
  return null;
}
