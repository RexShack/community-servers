// DayZ, from the public DZSA Launcher server list (https://dayzsalauncher.com). It lists every
// DayZ PC server that answers Steam queries, with mods, map and perspective, and needs no API key.
// Bohemia's official servers and passworded servers are left out, so the ranking is community only.
import { cacheLife } from "next/cache";
import { cleanText, formatNumber } from "../format";
import { emptyRanking, rankServers, type GameRanking, type ServerDetail, type ServerSummary } from "../types";
import { TOP_N, type GameProvider, type OnlineMap, type Snapshot } from "./types";

const LIST_URL = "https://dayzsalauncher.com/api/v1/launcher/servers/dayz";
const QUERY_URL = "https://dayzsalauncher.com/api/v1/query/";

const HEADERS = {
  "User-Agent": "ServerRanks/1.0 (+https://community-servers.vercel.app)",
  Accept: "application/json",
};

type DzsaServer = {
  name?: string;
  endpoint?: { ip?: string; port?: number };
  gamePort?: number;
  map?: string;
  players?: number;
  maxPlayers?: number;
  password?: boolean;
  version?: string;
  shard?: "public" | "private" | string;
  firstPersonOnly?: boolean;
  battlEye?: boolean;
  vac?: boolean;
  environment?: "w" | "l" | string;
  time?: string;
  timeAcceleration?: number;
  mods?: { name?: string; steamWorkshopId?: number }[];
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

const ID = /^(\d{1,3}(?:\.\d{1,3}){3})-(\d{1,5})$/;

/** URL-safe id: query address with a dash, e.g. 1.2.3.4-27016. */
function idOf(s: DzsaServer) {
  return `${s.endpoint?.ip}-${s.endpoint?.port}`;
}

const MAP_NAMES: Record<string, string> = {
  chernarusplus: "Chernarus",
  enoch: "Livonia",
  sakhal: "Sakhal",
  deerisle: "Deer Isle",
  namalsk: "Namalsk",
  banov: "Banov",
  nhchernobyl: "Chernobyl",
};

function mapName(raw: string | undefined) {
  const v = cleanText(raw).slice(0, 40);
  return MAP_NAMES[v.toLowerCase()] ?? v;
}

function isValid(s: DzsaServer) {
  return (
    !!s.endpoint?.ip &&
    !!s.endpoint.port &&
    isPublicIp(s.endpoint.ip) &&
    !s.password &&
    s.shard !== "public" &&
    typeof s.players === "number" &&
    s.players >= 0 &&
    !(s.maxPlayers && s.players > s.maxPlayers + 8)
  );
}

function toSummary(s: DzsaServer): Omit<ServerSummary, "rank"> {
  const map = mapName(s.map);
  const pov = s.firstPersonOnly ? "1PP" : "3PP";
  const mods = s.mods?.length ?? 0;
  const tags = [pov.toLowerCase(), mods ? "modded" : "vanilla", map.toLowerCase()].filter(Boolean);
  return {
    id: idOf(s),
    name: (cleanText(s.name) || idOf(s)).slice(0, 120),
    description: [map, pov, mods ? `${mods} mods` : "Vanilla"].filter(Boolean).join(" · "),
    players: Math.max(0, s.players ?? 0),
    maxPlayers: Math.max(0, s.maxPlayers ?? 0),
    gametype: pov,
    mapname: map,
    tags,
    locale: "",
    icon: null,
    boosts: 0,
    game: "dayz",
  };
}

async function fetchList(): Promise<DzsaServer[]> {
  const res = await fetch(LIST_URL, { headers: HEADERS, cache: "no-store" });
  if (!res.ok) throw new Error(`DZSA Launcher → HTTP ${res.status}`);
  const json = (await res.json()) as { status?: number; result?: DzsaServer[] };
  if (!Array.isArray(json.result)) throw new Error("DZSA Launcher returned no servers");
  return json.result;
}

function parseList(list: DzsaServer[]): Snapshot {
  const ranking = emptyRanking("dayz", null);
  const online: OnlineMap = new Map();
  const players: Omit<ServerSummary, "rank">[] = [];
  for (const s of list) {
    if (!isValid(s)) continue;
    // The list sometimes repeats a server.
    const id = idOf(s);
    if (online.has(id)) continue;
    online.set(id, { players: s.players ?? 0, maxPlayers: Math.max(0, s.maxPlayers ?? 0) });
    ranking.totals.servers += 1;
    ranking.totals.players += s.players ?? 0;
    if ((s.players ?? 0) > 0) players.push(toSummary(s));
  }
  ranking.servers = rankServers(players, TOP_N);
  return { ranking, online };
}

async function getDayzRanking(): Promise<GameRanking> {
  "use cache";
  let list: DzsaServer[];
  try {
    list = await fetchList();
  } catch (e) {
    cacheLife("seconds");
    return emptyRanking("dayz", e instanceof Error ? e.message : String(e));
  }
  cacheLife({ stale: 60, revalidate: 180, expire: 3600 });
  return parseList(list).ranking;
}

async function getDayzServer(id: string): Promise<ServerDetail | null> {
  "use cache";
  const m = ID.exec(id);
  if (!m || !isPublicIp(m[1]) || Number(m[2]) > 65535) {
    cacheLife("max");
    return null;
  }
  let s: DzsaServer | null = null;
  try {
    const res = await fetch(`${QUERY_URL}${m[1]}/${m[2]}`, { headers: HEADERS, cache: "no-store" });
    if (res.ok) {
      const json = (await res.json()) as { status?: number; result?: DzsaServer };
      if (json.status === 0 && json.result?.endpoint) s = json.result;
    }
  } catch {
    // treated as not found below
  }
  if (!s || !isValid(s)) {
    cacheLife("seconds");
    return null;
  }
  cacheLife({ stale: 30, revalidate: 60, expire: 600 });

  const summary = toSummary(s);
  const address = `${m[1]}:${s.gamePort ?? 2302}`;
  const mods = (s.mods ?? [])
    .filter((x) => x.name)
    .slice(0, 300)
    .map((x) => ({
      name: cleanText(x.name).slice(0, 80),
      href: x.steamWorkshopId ? `https://steamcommunity.com/sharedfiles/filedetails/?id=${x.steamWorkshopId}` : undefined,
    }));
  const details: ServerDetail["details"] = [
    { label: "Map", value: summary.mapname || "Unknown" },
    { label: "Perspective", value: s.firstPersonOnly ? "First person only" : "First and third person" },
  ];
  if (s.time) details.push({ label: "In-game time", value: cleanText(s.time).slice(0, 8) });
  if (s.timeAcceleration) details.push({ label: "Time speed", value: `${s.timeAcceleration}×` });
  details.push({ label: "BattlEye", value: s.battlEye ? "On" : "Off" });
  if (s.version) details.push({ label: "Version", value: cleanText(s.version).slice(0, 20) });
  if (s.environment) details.push({ label: "Host OS", value: s.environment === "l" ? "Linux" : "Windows" });
  details.push({ label: "Mods", value: formatNumber(mods.length) });

  return {
    ...summary,
    rank: 0,
    banner: null,
    owner: null,
    playerList: [],
    playerListNote: "DZSA Launcher doesn\u2019t publish player names for DayZ servers.",
    details,
    highlight: { label: "Mods", value: formatNumber(mods.length), hint: mods.length ? "From the Steam Workshop" : "Vanilla server" },
    addons: mods.length ? { label: "Mods", items: mods } : null,
    connect: null,
    address: { text: address, copy: true },
    joinHint: mods.length
      ? "Join with DZSA Launcher, which downloads the mods for you, or subscribe to the mods below and use Direct Connect in the DayZ launcher."
      : "In the DayZ launcher, open Direct Connect and paste this address.",
    discord: null,
  };
}

export const dayzProvider: GameProvider = {
  getRanking: () => getDayzRanking(),
  getServer: (_game, id) => getDayzServer(id),
  async getSnapshot() {
    try {
      return parseList(await fetchList());
    } catch (e) {
      return { ranking: emptyRanking("dayz", e instanceof Error ? e.message : String(e)), online: new Map() };
    }
  },
};
