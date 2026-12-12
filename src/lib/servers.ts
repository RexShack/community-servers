import { cacheLife } from "next/cache";
import { decodeStream, type RawServer } from "./proto";
import { GAMES, type GameId } from "./games";
import { cleanText } from "./format";

export type ServerSummary = {
  id: string;
  rank: number;
  name: string;
  description: string;
  players: number;
  maxPlayers: number;
  gametype: string;
  mapname: string;
  tags: string[];
  locale: string;
  icon: string | null;
  boosts: number;
  game: GameId;
};

export type RankingResult = {
  servers: Record<GameId, ServerSummary[]>;
  totals: Record<GameId, { servers: number; players: number }>;
  fetchedAt: string;
  error: string | null;
};

const LIST_URLS = [
  "https://frontend.cfx-services.net/api/servers/streamRedir/",
  "https://servers-frontend.fivem.net/api/servers/streamRedir/",
];

const SINGLE_URLS = [
  "https://frontend.cfx-services.net/api/servers/single/",
  "https://servers-frontend.fivem.net/api/servers/single/",
];

const HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
  Accept: "*/*",
};

/** How many servers we keep per game for the ranking pages. */
export const TOP_N = 300;

const ICON_HOSTS = /^https:\/\/([a-z0-9-]+\.)*(cfx-services\.net|fivem\.net|cfx\.re)\//i;

// Cfx.re now publishes each server's profile image as vars.icon_url. Older servers only have the
// legacy servers-live icon, addressed by iconVersion (proto3 leaves out a zero version).
function iconUrl(id: string, vars: Record<string, string>, iconVersion: number | undefined) {
  const url = vars.icon_url?.trim();
  if (url && ICON_HOSTS.test(url) && !/[\s"'<>]/.test(url)) return url;
  return `https://servers-live.fivem.net/servers/icon/${id}/${iconVersion ?? 0}.png`;
}

function gameOf(vars: Record<string, string>): GameId {
  return (vars.gamename || "").toLowerCase() === GAMES.redm.gamename ? "redm" : "fivem";
}

function parseTags(raw: string | undefined) {
  if (!raw) return [];
  return [
    ...new Set(
      raw
        .split(",")
        .map((t) => cleanText(t).toLowerCase())
        .filter((t) => t.length > 0 && t.length <= 24),
    ),
  ].slice(0, 8);
}

function toSummary(s: RawServer, game: GameId): Omit<ServerSummary, "rank"> {
  const name = cleanText(s.vars.sv_projectName) || cleanText(s.hostname) || s.id;
  const description = cleanText(s.vars.sv_projectDesc) || (s.vars.sv_projectName ? cleanText(s.hostname) : "");
  return {
    id: s.id,
    name: name.slice(0, 120),
    description: description.slice(0, 200),
    players: Math.max(0, s.clients),
    maxPlayers: Math.max(0, s.maxClients),
    gametype: cleanText(s.gametype).slice(0, 40),
    mapname: cleanText(s.mapname).slice(0, 40),
    tags: parseTags(s.vars.tags),
    locale: s.vars.locale && s.vars.locale !== "root-AQ" ? s.vars.locale : "",
    icon: iconUrl(s.id, s.vars, s.iconVersion),
    boosts: Math.max(0, s.upvotePower),
    game,
  };
}

async function fetchStream(): Promise<Uint8Array> {
  let lastErr: unknown;
  for (const url of LIST_URLS) {
    try {
      const res = await fetch(url, { headers: HEADERS, cache: "no-store", redirect: "follow" });
      if (!res.ok) throw new Error(`${url} → HTTP ${res.status}`);
      return new Uint8Array(await res.arrayBuffer());
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error("Server list unavailable");
}

function emptyResult(error: string | null): RankingResult {
  return {
    servers: { redm: [], fivem: [] },
    totals: { redm: { servers: 0, players: 0 }, fivem: { servers: 0, players: 0 } },
    fetchedAt: new Date().toISOString(),
    error,
  };
}

/** Live ranking of community servers, refreshed every few minutes. */
export async function getRankings(): Promise<RankingResult> {
  "use cache";
  let buf: Uint8Array;
  try {
    buf = await fetchStream();
  } catch (e) {
    // Don't keep a failure around for long, and never bake it into the build.
    cacheLife("seconds");
    return emptyResult(e instanceof Error ? e.message : String(e));
  }
  cacheLife({ stale: 60, revalidate: 180, expire: 3600 });

  const result = emptyResult(null);
  const buckets: Record<GameId, Omit<ServerSummary, "rank">[]> = { redm: [], fivem: [] };
  for (const raw of decodeStream(buf)) {
    if (!raw.id) continue;
    const game = gameOf(raw.vars);
    // Hide servers that report impossible numbers.
    if (raw.clients < 0 || (raw.maxClients > 0 && raw.clients > raw.maxClients + 64)) continue;
    result.totals[game].servers += 1;
    result.totals[game].players += Math.max(0, raw.clients);
    if (raw.clients > 0) buckets[game].push(toSummary(raw, game));
  }
  for (const game of Object.keys(buckets) as GameId[]) {
    result.servers[game] = buckets[game]
      .sort((a, b) => b.players - a.players || b.boosts - a.boosts || a.name.localeCompare(b.name))
      .slice(0, TOP_N)
      .map((s, i) => ({ ...s, rank: i + 1 }));
  }
  return result;
}

export type ServerDetail = ServerSummary & {
  banner: string | null;
  owner: { name: string; avatar: string | null; profile: string | null } | null;
  resources: string[];
  playerList: { name: string; ping: number }[];
  vars: Record<string, string>;
  lastSeen: string | null;
};

type SingleResponse = {
  EndPoint?: string;
  Data?: {
    clients?: number;
    sv_maxclients?: number;
    svMaxclients?: number;
    hostname?: string;
    gametype?: string;
    mapname?: string;
    resources?: string[];
    players?: { name?: string; ping?: number }[];
    vars?: Record<string, string>;
    iconVersion?: number;
    upvotePower?: number;
    ownerName?: string;
    ownerAvatar?: string;
    ownerProfile?: string;
    lastSeen?: string;
  };
};

const SAFE_URL = /^https:\/\/[^\s"'<>]+$/i;

export async function getServer(id: string): Promise<ServerDetail | null> {
  "use cache";
  if (!/^[a-z0-9]{3,12}$/i.test(id)) {
    cacheLife("max");
    return null;
  }
  let json: SingleResponse | null = null;
  for (const base of SINGLE_URLS) {
    try {
      const res = await fetch(base + encodeURIComponent(id), { headers: HEADERS, cache: "no-store" });
      if (res.status === 404) break;
      if (!res.ok) continue;
      json = (await res.json()) as SingleResponse;
      break;
    } catch {
      // try next host
    }
  }
  if (json) cacheLife({ stale: 30, revalidate: 60, expire: 600 });
  else cacheLife("seconds");
  const d = json?.Data;
  if (!d) return null;
  const vars = d.vars ?? {};
  const game = gameOf(vars);
  const summary = toSummary(
    {
      id,
      maxClients: d.sv_maxclients ?? d.svMaxclients ?? Number(vars.sv_maxClients ?? 0),
      clients: d.clients ?? 0,
      hostname: d.hostname ?? "",
      gametype: d.gametype ?? "",
      mapname: d.mapname ?? "",
      iconVersion: d.iconVersion ?? 0,
      vars,
      upvotePower: d.upvotePower ?? 0,
      burstPower: 0,
    },
    game,
  );
  const banner = vars.banner_detail || vars.banner_connecting || "";
  return {
    ...summary,
    rank: 0,
    banner: SAFE_URL.test(banner) ? banner : null,
    owner: d.ownerName
      ? {
          name: cleanText(d.ownerName),
          avatar: d.ownerAvatar && SAFE_URL.test(d.ownerAvatar) ? d.ownerAvatar : null,
          profile: d.ownerProfile && SAFE_URL.test(d.ownerProfile) ? d.ownerProfile : null,
        }
      : null,
    resources: (d.resources ?? []).filter((r) => typeof r === "string").slice(0, 400).sort(),
    playerList: (d.players ?? [])
      .map((p) => ({ name: cleanText(p.name).slice(0, 40), ping: p.ping ?? 0 }))
      .sort((a, b) => a.name.localeCompare(b.name)),
    vars: Object.fromEntries(
      Object.entries(vars)
        .filter(([k]) => !k.startsWith("banner_") && k !== "sv_projectDesc" && k !== "icon_url")
        .slice(0, 40)
        .map(([k, v]) => [k, cleanText(String(v)).slice(0, 200)]),
    ),
    lastSeen: d.lastSeen ?? null,
  };
}
