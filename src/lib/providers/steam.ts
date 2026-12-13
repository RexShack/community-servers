// Valve's master server list (IGameServersService/GetServerList), shared by the games read from
// Steam. It needs a free Web API key in STEAM_API_KEY (https://steamcommunity.com/dev/apikey).
const LIST_URL = "https://api.steampowered.com/IGameServersService/GetServerList/v1/";
const LIMIT = 10000;

export type SteamServer = {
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
  /** Keywords. Readable for Rust; an encoded binary blob for 7 Days to Die. */
  gametype?: string;
};

const IPV4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;

/** Public IPv4 only: skips 0.0.0.0, LAN and loopback addresses that some servers report. */
export function isPublicIp(ip: string) {
  const m = IPV4.exec(ip);
  if (!m) return false;
  const [a, b] = [Number(m[1]), Number(m[2])];
  if (m.slice(1).some((p) => Number(p) > 255)) return false;
  return !(a === 0 || a === 10 || a === 127 || a >= 224 || (a === 192 && b === 168) || (a === 172 && b >= 16 && b <= 31) || (a === 169 && b === 254) || (a === 100 && b >= 64 && b <= 127));
}

/** Server ids are the Steam query address with a dash, e.g. 1.2.3.4-26900. */
export const ID = /^(\d{1,3}(?:\.\d{1,3}){3})-(\d{1,5})$/;

export function splitAddr(addr: string | undefined): [string, number] | null {
  const m = /^(\d{1,3}(?:\.\d{1,3}){3}):(\d{1,5})$/.exec(addr ?? "");
  if (!m || !isPublicIp(m[1])) return null;
  return [m[1], Number(m[2])];
}

export function idOf(s: SteamServer) {
  return (s.addr ?? "").replace(":", "-");
}

/** Steam's region codes. */
export const REGIONS: Record<number, string> = {
  0: "US East",
  1: "US West",
  2: "South America",
  3: "Europe",
  4: "Asia",
  5: "Australia",
  6: "Middle East",
  7: "Africa",
};

export function isValid(s: SteamServer) {
  return (
    !!splitAddr(s.addr) &&
    s.dedicated !== false &&
    typeof s.players === "number" &&
    s.players >= 0 &&
    !(s.max_players && s.players > s.max_players + 8)
  );
}

export function humans(s: SteamServer) {
  return Math.max(0, (s.players ?? 0) - Math.max(0, s.bots ?? 0));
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
 * Steam returns at most LIMIT servers per call, mostly empty ones for the games here. So servers
 * with players and empty servers are asked for separately: the ranking gets every populated
 * server, and the stats get up to LIMIT empty ones to tell "quiet" from "offline".
 */
export async function fetchList(appId: number, filterExtra = "", limit = LIMIT): Promise<SteamServer[]> {
  const base = `\\appid\\${appId}${filterExtra}`;
  const [busy, quiet] = await Promise.all([query(`${base}\\empty\\1`, limit), query(`${base}\\noplayers\\1`, limit)]);
  if (busy.length === 0 && quiet.length === 0) return query(base, limit);
  return [...busy, ...quiet];
}
