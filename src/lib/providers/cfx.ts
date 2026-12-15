// RedM and FiveM, from the public Cfx.re server list. One stream carries both games, so it's
// fetched and cached once and split by `gamename`.
import { cacheLife } from "next/cache";
import { decodeStream, type RawServer } from "./cfx-proto";
import { GAMES, type GameId } from "../games";
import { cleanText, formatNumber } from "../format";
import { inferMeta } from "../server-meta";
import { discordUrl, emptyRanking, rankServers, type GameRanking, type ServerDetail, type ServerSummary } from "../types";
import { TOP_N, type GameProvider, type OnlineMap, type Snapshot } from "./types";

type CfxGame = Extract<GameId, "redm" | "fivem">;

const CFX: Record<CfxGame, { gamename: string; protocol: string }> = {
  redm: { gamename: "rdr3", protocol: "redm" },
  fivem: { gamename: "gta5", protocol: "fivem" },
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

const ICON_HOSTS = /^https:\/\/([a-z0-9-]+\.)*(cfx-services\.net|fivem\.net|cfx\.re)\//i;
const SAFE_URL = /^https:\/\/[^\s"'<>]+$/i;

function isCfxGame(game: GameId): game is CfxGame {
  return game in CFX;
}

// Cfx.re now publishes each server's profile image as vars.icon_url. Older servers only have the
// legacy servers-live icon, addressed by iconVersion (proto3 leaves out a zero version).
function iconUrl(id: string, vars: Record<string, string>, iconVersion: number | undefined) {
  const url = vars.icon_url?.trim();
  if (url && ICON_HOSTS.test(url) && !/[\s"'<>]/.test(url)) return url;
  return `https://servers-live.fivem.net/servers/icon/${id}/${iconVersion ?? 0}.png`;
}

function gameOf(vars: Record<string, string>): CfxGame {
  return (vars.gamename || "").toLowerCase() === CFX.redm.gamename ? "redm" : "fivem";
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

// Owners put their invite in a "discord" convar (spelt various ways), or only in the description or
// server name.
function discordOf(vars: Record<string, string>, hostname: string) {
  const convars = Object.entries(vars)
    .filter(([key]) => /discord/i.test(key))
    .map(([, value]) => value);
  return discordUrl(...convars, vars.sv_projectDesc, vars.sv_projectName, hostname);
}

function toSummary(s: RawServer, game: CfxGame): Omit<ServerSummary, "rank"> {
  const name = cleanText(s.vars.sv_projectName) || cleanText(s.hostname) || s.id;
  const description = cleanText(s.vars.sv_projectDesc) || (s.vars.sv_projectName ? cleanText(s.hostname) : "");
  const base = {
    id: s.id,
    name: name.slice(0, 120),
    description: description.slice(0, 250),
    players: Math.max(0, s.clients),
    maxPlayers: Math.max(0, s.maxClients),
    gametype: cleanText(s.gametype).slice(0, 40),
    mapname: cleanText(s.mapname).slice(0, 40),
    tags: parseTags(s.vars.tags),
  };
  const meta = inferMeta(game, base);
  return {
    ...base,
    locale: s.vars.locale && s.vars.locale !== "root-AQ" ? s.vars.locale : "",
    icon: iconUrl(s.id, s.vars, s.iconVersion),
    discord: discordOf(s.vars, s.hostname),
    framework: meta.framework,
    styles: meta.styles,
    whitelist: meta.whitelist,
    boosts: 0,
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

type CfxParsed = { rankings: Record<CfxGame, GameRanking>; online: Record<CfxGame, OnlineMap> };

/** Servers with this many slots or fewer are treated as dev/test servers and ignored. */
const MIN_SLOTS = 5;

function parseList(buf: Uint8Array): CfxParsed {
  const rankings = { redm: emptyRanking("redm", null), fivem: emptyRanking("fivem", null) };
  const online: Record<CfxGame, OnlineMap> = { redm: new Map(), fivem: new Map() };
  const buckets: Record<CfxGame, Omit<ServerSummary, "rank">[]> = { redm: [], fivem: [] };
  for (const raw of decodeStream(buf)) {
    if (!raw.id) continue;
    const game = gameOf(raw.vars);
    // Hide servers that report impossible numbers.
    if (raw.clients < 0 || (raw.maxClients > 0 && raw.clients > raw.maxClients + 64)) continue;
    // Ignore tiny servers (5 slots or fewer): they are almost always dev/test servers.
    if (raw.maxClients > 0 && raw.maxClients <= MIN_SLOTS) continue;
    rankings[game].totals.servers += 1;
    rankings[game].totals.players += Math.max(0, raw.clients);
    online[game].set(raw.id, { players: Math.max(0, raw.clients), maxPlayers: Math.max(0, raw.maxClients) });
    if (raw.clients > 0) buckets[game].push(toSummary(raw, game));
  }
  for (const game of Object.keys(buckets) as CfxGame[]) {
    rankings[game].servers = rankServers(buckets[game], TOP_N);
  }
  return { rankings, online };
}

/** Both Cfx.re games from one fetch, refreshed every few minutes. */
async function getCfxRankings(): Promise<Record<CfxGame, GameRanking>> {
  "use cache";
  let buf: Uint8Array;
  try {
    buf = await fetchStream();
  } catch (e) {
    // Don't keep a failure around for long, and never bake it into the build.
    cacheLife("seconds");
    const msg = e instanceof Error ? e.message : String(e);
    console.error("Server list failed", msg);
    return { redm: emptyRanking("redm", msg), fivem: emptyRanking("fivem", msg) };
  }
  cacheLife({ stale: 60, revalidate: 180, expire: 3600 });
  return parseList(buf).rankings;
}

// The collector asks for RedM and FiveM one after the other; share one download between them.
let fresh: { at: number; data: Promise<CfxParsed> } | null = null;
function getFreshList(): Promise<CfxParsed> {
  if (!fresh || Date.now() - fresh.at > 60_000) {
    const data = fetchStream().then(parseList);
    fresh = { at: Date.now(), data };
    data.catch(() => {
      if (fresh?.data === data) fresh = null;
    });
  }
  return fresh.data;
}

// Many servers now hide player names: the list comes back as "Player" (or "Anon0", "Anon1", ...)
// with a 0 ms ping. Such a list tells visitors nothing, so it's dropped and the page says why.
const GENERIC_NAME = /^(player|anon(ymous)?|unknown|hidden)?\s*#?\d*$/i;

function playerListOf(players: { name?: string; ping?: number }[]): Pick<ServerDetail, "playerList" | "playerListNote"> {
  const list = players.map((p) => ({ name: cleanText(p.name).slice(0, 40), ping: Math.max(0, p.ping ?? 0) }));
  if (list.length === 0) return { playerList: [], playerListNote: "This server doesn\u2019t share its player list." };
  const named = list.filter((p) => !GENERIC_NAME.test(p.name));
  if (named.length < list.length * 0.5) {
    return { playerList: [], playerListNote: "This server hides player names, so only the player count is shown." };
  }
  const pings = list.some((p) => p.ping > 0);
  return {
    playerList: named.map((p) => ({ name: p.name, ping: pings ? p.ping : null })).sort((a, b) => a.name.localeCompare(b.name)),
    playerListNote: null,
  };
}

type SingleResponse = {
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
    ownerName?: string;
    ownerProfile?: string;
  };
};

/** A Cfx.re server by join code, whichever game it belongs to. */
export async function getCfxServer(id: string): Promise<ServerDetail | null> {
  "use cache";
  // Join codes are lower case. Accepting other cases would slip past hidden flags, which match exactly.
  if (!/^[a-z0-9]{3,12}$/.test(id)) {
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
    },
    game,
  );
  const banner = vars.banner_detail || vars.banner_connecting || "";
  const resources = (d.resources ?? []).filter((r) => typeof r === "string").slice(0, 400).sort();
  const details: ServerDetail["details"] = [];
  if (summary.gametype) details.push({ label: "Game mode", value: summary.gametype });
  if (summary.mapname) details.push({ label: "Map", value: summary.mapname });
  if (vars.sv_enforceGameBuild) details.push({ label: "Game build", value: cleanText(vars.sv_enforceGameBuild).slice(0, 20) });
  if (vars.onesync_enabled) details.push({ label: "OneSync", value: vars.onesync_enabled === "true" ? "Enabled" : "Disabled" });
  details.push({ label: "Resources", value: formatNumber(resources.length) });

  return {
    ...summary,
    rank: 0,
    banner: SAFE_URL.test(banner) ? banner : null,
    owner: d.ownerName
      ? {
          name: cleanText(d.ownerName),
          profile: d.ownerProfile && SAFE_URL.test(d.ownerProfile) ? d.ownerProfile : null,
        }
      : null,
    ...playerListOf(d.players ?? []),
    details,
    addons: resources.length ? { items: resources } : null,
    connect: { label: `Connect in ${GAMES[game].name}`, href: `${CFX[game].protocol}://connect/cfx.re/join/${id}` },
    address: `cfx.re/join/${id}`,
    discord: summary.discord ?? null,
  };
}

/** The server's public convars straight from Cfx.re, never cached. Null when it is offline or unknown. */
export async function fetchServerVars(id: string): Promise<Record<string, string> | null> {
  if (!/^[a-z0-9]{3,12}$/.test(id)) return null;
  for (const base of SINGLE_URLS) {
    try {
      const res = await fetch(base + encodeURIComponent(id), { headers: HEADERS, cache: "no-store", signal: AbortSignal.timeout(6000) });
      if (res.status === 404) return null;
      if (!res.ok) continue;
      const json = (await res.json()) as SingleResponse;
      return json.Data?.vars ?? null;
    } catch {
      // try the next host
    }
  }
  return null;
}

export const cfxProvider: GameProvider = {
  async getRanking(game) {
    if (!isCfxGame(game)) return emptyRanking(game, "Not a Cfx.re game");
    return (await getCfxRankings())[game];
  },
  async getServer(game, id) {
    const server = await getCfxServer(id);
    return server && server.game === game ? server : null;
  },
  async getSnapshot(game): Promise<Snapshot> {
    if (!isCfxGame(game)) return { ranking: emptyRanking(game, "Not a Cfx.re game"), online: new Map() };
    try {
      const list = await getFreshList();
      return { ranking: list.rankings[game], online: list.online[game] };
    } catch (e) {
      return { ranking: emptyRanking(game, e instanceof Error ? e.message : String(e)), online: new Map() };
    }
  },
};
