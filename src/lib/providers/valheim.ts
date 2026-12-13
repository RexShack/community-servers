// Valheim, from Steam's game server list (app 892970). Needs STEAM_API_KEY, like the other Steam games.
//
// Only servers on Steam's networking appear in that list: a server started with -crossplay runs on
// PlayFab instead and can't be seen here. Valheim has no official servers, and Steam doesn't say
// whether a server has a password.
import { cacheLife } from "next/cache";
import { cleanText } from "../format";
import { emptyRanking, rankServers, type GameRanking, type ServerDetail, type ServerSummary } from "../types";
import { TOP_N, type GameProvider, type OnlineMap, type Snapshot } from "./types";
import { fetchList, humans, ID, idOf, isPublicIp, isValid, REGIONS, type SteamServer } from "./steam";

const APP_ID = 892970;

function counts(s: SteamServer) {
  return { players: humans(s), maxPlayers: Math.max(0, s.max_players ?? 0) };
}

function toSummary(s: SteamServer): Omit<ServerSummary, "rank"> {
  return {
    id: idOf(s),
    name: (cleanText(s.name) || idOf(s)).slice(0, 120),
    description: REGIONS[s.region ?? -1] ?? "",
    ...counts(s),
    gametype: "",
    mapname: cleanText(s.map).slice(0, 40),
    tags: [],
    locale: "",
    icon: null,
    boosts: 0,
    game: "valheim",
  };
}

function parseList(list: SteamServer[]): Snapshot {
  const ranking = emptyRanking("valheim", null);
  const online: OnlineMap = new Map();
  const busy: Omit<ServerSummary, "rank">[] = [];
  for (const s of list) {
    if (!isValid(s)) continue;
    const id = idOf(s);
    if (online.has(id)) continue;
    const c = counts(s);
    online.set(id, c);
    ranking.totals.servers += 1;
    ranking.totals.players += c.players;
    if (c.players > 0) busy.push(toSummary(s));
  }
  ranking.servers = rankServers(busy, TOP_N);
  return { ranking, online };
}

async function getValheimRanking(): Promise<GameRanking> {
  "use cache";
  let list: SteamServer[];
  try {
    list = await fetchList(APP_ID);
  } catch (e) {
    cacheLife("seconds");
    return emptyRanking("valheim", e instanceof Error ? e.message : String(e));
  }
  if (list.length === 0) {
    cacheLife("seconds");
    return emptyRanking("valheim", "Steam returned no servers");
  }
  cacheLife({ stale: 60, revalidate: 180, expire: 3600 });
  return parseList(list).ranking;
}

async function getValheimServer(id: string): Promise<ServerDetail | null> {
  "use cache";
  const m = ID.exec(id);
  if (!m || !isPublicIp(m[1]) || Number(m[2]) > 65535) {
    cacheLife("max");
    return null;
  }
  let s: SteamServer | null = null;
  try {
    const list = await fetchList(APP_ID, `\\addr\\${m[1]}:${m[2]}`, 5);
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
  const details: ServerDetail["details"] = [];
  const region = REGIONS[s.region ?? -1];
  if (region) details.push({ label: "Region", value: region });
  if (s.version) details.push({ label: "Version", value: cleanText(s.version).slice(0, 24) });
  if (s.os) details.push({ label: "Host OS", value: s.os === "l" ? "Linux" : "Windows" });

  return {
    ...summary,
    rank: 0,
    banner: null,
    owner: null,
    playerList: [],
    playerListNote: "Steam doesn’t publish player names for Valheim servers.",
    details,
    highlight: { label: "Region", value: region ?? "Unknown" },
    addons: null,
    connect: { label: "Join with Steam", href: `steam://run/${APP_ID}//+connect%20${address}` },
    address: { text: address, copy: true },
    joinHint: "If the button doesn’t join the server, open Valheim, choose Join Game, then Join IP and paste this address. Some servers ask for a password.",
    discord: null,
  };
}

export const valheimProvider: GameProvider = {
  getRanking: () => getValheimRanking(),
  getServer: (_game, id) => getValheimServer(id),
  async getSnapshot() {
    try {
      const list = await fetchList(APP_ID);
      if (list.length === 0) throw new Error("Steam returned no servers");
      return parseList(list);
    } catch (e) {
      return { ranking: emptyRanking("valheim", e instanceof Error ? e.message : String(e)), online: new Map() };
    }
  },
};
