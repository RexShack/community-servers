// 7 Days to Die, from Steam's own game server list (IGameServersService/GetServerList, app 251570).
// There's no community list like DZSA for this game, so this reads Valve's master server through the
// Steam Web API, which needs a free key in the STEAM_API_KEY environment variable
// (https://steamcommunity.com/dev/apikey). Without one the game shows as unavailable.
//
// The Fun Pimps don't run official servers, so every listed server is a community one. Passworded,
// non-dedicated and LAN/0.0.0.0 servers are left out.
import { cacheLife } from "next/cache";
import { cleanText } from "../format";
import { emptyRanking, rankServers, type GameRanking, type ServerDetail, type ServerSummary } from "../types";
import { TOP_N, type GameProvider, type OnlineMap, type Snapshot } from "./types";

const APP_ID = 251570;
const LIST_URL = "https://api.steampowered.com/IGameServersService/GetServerList/v1/";
/** 7 Days to Die has a few thousand servers, well under this. */
const LIMIT = 10000;

type SteamServer = {
  addr?: string;
  gameport?: number;
  steamid?: string;
  name?: string;
  appid?: number;
  gamedir?: string;
  version?: string;
  product?: string;
  region?: number;
  players?: number;
  max_players?: number;
  bots?: number;
  map?: string;
  secure?: boolean;
  dedicated?: boolean;
  os?: string;
  gametype?: string;
};

const IPV4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;

/** Public IPv4 only: skips 0.0.0.0, LAN and loopback addresses that some servers report. */
function isPublicIp(ip: string) {
  const m = IPV4.exec(ip);
  if (!m) return false;
  const [a, b] = [Number(m[1]), Number(m[2])];
  if (m.slice(1).some((p) => Number(p) > 255)) return false;
  return !(a === 0 || a === 10 || a === 127 || a >= 224 || (a === 192 && b === 168) || (a === 172 && b >= 16 && b <= 31) || (a === 169 && b === 254) || (a === 100 && b >= 64 && b <= 127));
}

/** Server ids are the Steam query address with a dash, e.g. 1.2.3.4-26900. */
const ID = /^(\d{1,3}(?:\.\d{1,3}){3})-(\d{1,5})$/;

function splitAddr(addr: string | undefined): [string, number] | null {
  const m = /^(\d{1,3}(?:\.\d{1,3}){3}):(\d{1,5})$/.exec(addr ?? "");
  if (!m || !isPublicIp(m[1])) return null;
  return [m[1], Number(m[2])];
}

function idOf(s: SteamServer) {
  return (s.addr ?? "").replace(":", "-");
}

/** Steam's region codes. */
const REGIONS: Record<number, string> = {
  0: "US East",
  1: "US West",
  2: "South America",
  3: "Europe",
  4: "Asia",
  5: "Australia",
  6: "Middle East",
  7: "Africa",
};

/** "Navezgane", the hand-made map; "PREGENxx" are the bundled generated worlds; anything else is a random world. */
function worldKind(map: string) {
  const m = map.toLowerCase();
  if (m === "navezgane") return "Navezgane";
  if (m.startsWith("pregen")) return "Pregen world";
  return map ? "Random world" : "";
}

/**
 * Some servers put short keywords in the Steam "gametype" field. Keep the ones that read as tags
 * (no key=value noise, short, letters first).
 */
function keywordsOf(raw: string | undefined) {
  return cleanText(raw)
    .split(/[,;]/)
    .map((t) => t.trim().toLowerCase())
    .filter((t) => t.length >= 2 && t.length <= 24 && /^[a-z]/.test(t) && !/[=:]/.test(t))
    .slice(0, 6);
}

function isValid(s: SteamServer) {
  return (
    !!splitAddr(s.addr) &&
    s.dedicated !== false &&
    typeof s.players === "number" &&
    s.players >= 0 &&
    !(s.max_players && s.players > s.max_players + 8)
  );
}

function humans(s: SteamServer) {
  return Math.max(0, (s.players ?? 0) - Math.max(0, s.bots ?? 0));
}

function toSummary(s: SteamServer): Omit<ServerSummary, "rank"> {
  const map = cleanText(s.map).slice(0, 40);
  const world = worldKind(map);
  const region = REGIONS[s.region ?? -1] ?? "";
  const tags = [...new Set([world.toLowerCase(), ...keywordsOf(s.gametype)].filter(Boolean))];
  return {
    id: idOf(s),
    name: (cleanText(s.name) || idOf(s)).slice(0, 120),
    description: [map, region].filter(Boolean).join(" · "),
    players: humans(s),
    maxPlayers: Math.max(0, s.max_players ?? 0),
    gametype: world,
    mapname: map,
    tags,
    locale: "",
    icon: null,
    boosts: 0,
    game: "7dtd",
  };
}

async function query(filter: string, limit: number): Promise<SteamServer[]> {
  const key = process.env.STEAM_API_KEY;
  if (!key) throw new Error("No Steam Web API key (STEAM_API_KEY is not set)");
  const url = `${LIST_URL}?${new URLSearchParams({ key, filter, limit: String(limit) })}`;
  const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(20_000) });
  // Never echo the URL: it holds the key.
  if (!res.ok) throw new Error(`Steam server list → HTTP ${res.status}`);
  const json = (await res.json()) as { response?: { servers?: SteamServer[] } };
  return json.response?.servers ?? [];
}

/**
 * Steam returns at most LIMIT servers per call and 7 Days to Die lists more than that, mostly
 * empty ones. So servers with players and empty servers are asked for separately: the ranking
 * needs every populated server, and the stats need empty ones to tell "quiet" from "offline".
 */
async function fetchList(filterExtra = "", limit = LIMIT): Promise<SteamServer[]> {
  const base = `\\appid\\${APP_ID}${filterExtra}`;
  const [busy, quiet] = await Promise.all([query(`${base}\\empty\\1`, limit), query(`${base}\\noplayers\\1`, limit)]);
  if (process.env.SDTD_DEBUG !== "0" && !filterExtra) {
    const [pw, ded] = await Promise.all([query(`${base}\\password\\0`, 5), query(`${base}\\dedicated\\1`, 5)]);
    console.log(`[7dtd] busy=${busy.length} quiet=${quiet.length} pw0=${pw.length} ded1=${ded.length} keys=${Object.keys(busy[0] ?? {}).join(",")} sample=${JSON.stringify(busy[0] ?? null)}`);
  }
  if (busy.length === 0 && quiet.length === 0) return query(base, limit);
  return [...busy, ...quiet];
}

function parseList(list: SteamServer[]): Snapshot {
  const ranking = emptyRanking("7dtd", null);
  const online: OnlineMap = new Map();
  const players: Omit<ServerSummary, "rank">[] = [];
  for (const s of list) {
    if (!isValid(s)) continue;
    const id = idOf(s);
    if (online.has(id)) continue;
    const n = humans(s);
    online.set(id, { players: n, maxPlayers: Math.max(0, s.max_players ?? 0) });
    ranking.totals.servers += 1;
    ranking.totals.players += n;
    if (n > 0) players.push(toSummary(s));
  }
  ranking.servers = rankServers(players, TOP_N);
  return { ranking, online };
}

async function getSdtdRanking(): Promise<GameRanking> {
  "use cache";
  let list: SteamServer[];
  try {
    list = await fetchList();
  } catch (e) {
    cacheLife("seconds");
    return emptyRanking("7dtd", e instanceof Error ? e.message : String(e));
  }
  if (list.length === 0) {
    cacheLife("seconds");
    return emptyRanking("7dtd", "Steam returned no servers");
  }
  cacheLife({ stale: 60, revalidate: 180, expire: 3600 });
  return parseList(list).ranking;
}

async function getSdtdServer(id: string): Promise<ServerDetail | null> {
  "use cache";
  const m = ID.exec(id);
  if (!m || !isPublicIp(m[1]) || Number(m[2]) > 65535) {
    cacheLife("max");
    return null;
  }
  let s: SteamServer | null = null;
  try {
    const list = await fetchList(`\\addr\\${m[1]}:${m[2]}`, 5);
    s = list.find((x) => x.addr === `${m[1]}:${m[2]}`) ?? null;
  } catch {
    // treated as not found below
  }
  if (!s || !isValid(s)) {
    cacheLife("seconds");
    return null;
  }
  cacheLife({ stale: 30, revalidate: 60, expire: 600 });

  const summary = toSummary(s);
  const address = `${m[1]}:${s.gameport ?? Number(m[2])}`;
  const details: ServerDetail["details"] = [
    { label: "World", value: summary.mapname || "Unknown" },
    { label: "World type", value: summary.gametype || "Unknown" },
  ];
  const region = REGIONS[s.region ?? -1];
  if (region) details.push({ label: "Region", value: region });
  if (s.version) details.push({ label: "Version", value: cleanText(s.version).slice(0, 24) });
  details.push({ label: "Anti-cheat", value: s.secure ? "EAC on" : "EAC off" });
  if (s.os) details.push({ label: "Host OS", value: s.os === "l" ? "Linux" : "Windows" });
  const keywords = keywordsOf(s.gametype);
  if (keywords.length) details.push({ label: "Keywords", value: keywords.join(", ") });

  return {
    ...summary,
    rank: 0,
    banner: null,
    owner: null,
    playerList: [],
    playerListNote: "Steam doesn’t publish player names for 7 Days to Die servers.",
    details,
    highlight: { label: "World", value: summary.mapname || "Unknown", hint: summary.gametype || undefined },
    addons: null,
    connect: { label: "Join with Steam", href: `steam://connect/${address}` },
    address: { text: address, copy: true },
    joinHint: "If the button doesn’t start the game, open 7 Days to Die, choose Join a Game, then Connect to IP and paste this address.",
    discord: null,
  };
}

export const sdtdProvider: GameProvider = {
  getRanking: () => getSdtdRanking(),
  getServer: (_game, id) => getSdtdServer(id),
  async getSnapshot() {
    try {
      const list = await fetchList();
      if (list.length === 0) throw new Error("Steam returned no servers");
      return parseList(list);
    } catch (e) {
      return { ranking: emptyRanking("7dtd", e instanceof Error ? e.message : String(e)), online: new Map() };
    }
  },
};
