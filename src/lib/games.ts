// Client-safe metadata for every game the site ranks. To add a game:
//   1. add its id and metadata here,
//   2. write a provider in src/lib/providers/ (see types.ts) and register it in src/lib/servers.ts.
// Pages, navigation, the API and the home page all read from this list.

export type GameId = "redm" | "fivem" | "dayz" | "7dtd";

export type GameMeta = {
  id: GameId;
  /** Short name used in navigation and headings. */
  name: string;
  /** The base game, shown as a subtitle. */
  title: string;
  accent: string;
  /** Where the live data comes from, shown in the UI. */
  source: { name: string; url: string };
  /** Whether servers have a "boosts" score (Cfx.re upvote power) worth sorting by. */
  boosts: boolean;
};

export const GAMES: Record<GameId, GameMeta> = {
  redm: {
    id: "redm",
    name: "RedM",
    title: "Red Dead Redemption 2",
    accent: "#c2410c",
    source: { name: "Cfx.re", url: "https://cfx.re/" },
    boosts: true,
  },
  fivem: {
    id: "fivem",
    name: "FiveM",
    title: "Grand Theft Auto V",
    accent: "#f59e0b",
    source: { name: "Cfx.re", url: "https://cfx.re/" },
    boosts: true,
  },
  dayz: {
    id: "dayz",
    name: "DayZ",
    title: "DayZ",
    accent: "#65a30d",
    source: { name: "DZSA Launcher", url: "https://dayzsalauncher.com/" },
    boosts: false,
  },
  "7dtd": {
    id: "7dtd",
    name: "7 Days to Die",
    title: "7 Days to Die",
    accent: "#dc2626",
    source: { name: "Steam", url: "https://store.steampowered.com/app/251570/" },
    boosts: false,
  },
};

/** Display order across the site. */
export const GAME_IDS: GameId[] = ["redm", "fivem", "dayz", "7dtd"];

export function isGameId(v: string): v is GameId {
  return Object.hasOwn(GAMES, v);
}

/** Unique data sources, for credits ("Live player counts from …"). */
export const SOURCES = [...new Map(GAME_IDS.map((id) => [GAMES[id].source.name, GAMES[id].source])).values()];
