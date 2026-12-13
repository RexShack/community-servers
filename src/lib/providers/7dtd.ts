// 7 Days to Die, from Steam's own game server list (IGameServersService/GetServerList, app 251570).
// There's no community list like DZSA for this game, so this reads Valve's master server through the
// Steam Web API, which needs a free key in the STEAM_API_KEY environment variable
// (https://steamcommunity.com/dev/apikey). Without one the game shows as unavailable.
//
// The Fun Pimps don't run official servers, so every listed server is a community one. Non-dedicated
// and LAN/0.0.0.0 servers are left out. Steam's list has no password flag for this game (the
// \password\0 filter returns nothing), so passworded servers can't be told apart.
import { cacheLife } from "next/cache";
import { cleanText } from "../format";
import { emptyRanking, rankServers, type GameRanking, type ServerDetail, type ServerSummary } from "../types";
import { TOP_N, type GameProvider, type OnlineMap, type Snapshot } from "./types";
import { fetchList, humans, ID, idOf, isPublicIp, isValid, REGIONS, type SteamServer } from "./steam";

const APP_ID = 251570;

/** "Navezgane", the hand-made map; "PREGENxx" are the bundled generated worlds; anything else is a random world. */
function worldKind(map: string) {
  const m = map.toLowerCase();
  if (m === "navezgane") return "Navezgane";
  if (m.startsWith("pregen")) return "Pregen world";
  return map ? "Random world" : "";
}

/** Steam pads versions like "01.03.50"; show "1.3.50". */
function versionOf(raw: string | undefined) {
  const v = cleanText(raw).slice(0, 24);
  return /^\d+(\.\d+)+$/.test(v) ? v.split(".").map((p) => String(Number(p))).join(".") : v;
}

function toSummary(s: SteamServer): Omit<ServerSummary, "rank"> {
  const map = cleanText(s.map).slice(0, 40);
  const world = worldKind(map);
  const region = REGIONS[s.region ?? -1] ?? "";
  const tags = world ? [world.toLowerCase()] : [];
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
    list = await fetchList(APP_ID);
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
  const details: ServerDetail["details"] = [
    { label: "World", value: summary.mapname || "Unknown" },
    { label: "World type", value: summary.gametype || "Unknown" },
  ];
  const region = REGIONS[s.region ?? -1];
  if (region) details.push({ label: "Region", value: region });
  if (s.version) details.push({ label: "Version", value: versionOf(s.version) });
  details.push({ label: "Anti-cheat", value: s.secure ? "EAC on" : "EAC off" });
  if (s.os) details.push({ label: "Host OS", value: s.os === "l" ? "Linux" : "Windows" });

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
      const list = await fetchList(APP_ID);
      if (list.length === 0) throw new Error("Steam returned no servers");
      return parseList(list);
    } catch (e) {
      return { ranking: emptyRanking("7dtd", e instanceof Error ? e.message : String(e)), online: new Map() };
    }
  },
};
