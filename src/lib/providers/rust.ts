// Rust, from Steam's game server list (app 252490). Needs STEAM_API_KEY, like 7 Days to Die.
//
// A Rust server describes itself in Steam's "gametype" string, e.g.
// "mp200,cp150,qp3,born1765450000,gmrust,^w^v,^z": max players, current players, queue, when the
// map was last wiped, game mode, and browser tags compressed to "^" plus a letter
// (https://wiki.facepunch.com/rust/server-browser-tags). Facepunch's own servers are left out.
// Every number is reported by the server itself.
import { cacheLife } from "next/cache";
import { cleanText } from "../format";
import { emptyRanking, rankServers, type GameRanking, type ServerDetail, type ServerSummary } from "../types";
import { TOP_N, type GameProvider, type OnlineMap, type Snapshot } from "./types";
import { fetchList, humans, ID, idOf, isPublicIp, isValid, REGIONS, type SteamServer } from "./steam";

const APP_ID = 252490;

/** Tag values and their compressed letters. Shown under the label on the right. */
const TAGS: [string, string, string][] = [
  ["monthly", "m", "monthly"],
  ["biweekly", "b", "biweekly"],
  ["weekly", "w", "weekly"],
  ["vanilla", "v", "vanilla"],
  ["hardcore", "h", "hardcore"],
  ["softcore", "s", "softcore"],
  ["pve", "p", "pve"],
  ["roleplay", "r", "roleplay"],
  ["creative", "c", "creative"],
  ["minigame", "e", "minigame"],
  ["training", "d", "combat training"],
  ["battlefield", "i", "battlefield"],
  ["broyale", "j", "battle royale"],
  ["builds", "k", "build server"],
  ["primitive", "u", "primitive"],
  ["modded", "z", "modded"],
  ["oxide", "o", "oxide"],
  ["carbon", "y", "carbon"],
];

function keywords(raw: string | undefined) {
  const words = (raw ?? "").split(",").map((w) => w.trim()).filter(Boolean);
  const plain = new Set(words.map((w) => w.toLowerCase()));
  const packed = new Set(words.filter((w) => w.startsWith("^")).join("").split("^").filter(Boolean));
  const num = (key: string) => {
    const m = words.map((w) => new RegExp(`^${key}(\\d+)$`).exec(w)).find(Boolean);
    return m ? Number(m[1]) : null;
  };
  return {
    players: num("cp"),
    maxPlayers: num("mp"),
    queue: num("qp"),
    born: num("born"),
    tags: TAGS.filter(([value, letter]) => plain.has(value) || packed.has(letter)).map(([, , label]) => label),
  };
}

/**
 * Steam's own player fields stop at 255, so the counts in the keywords win when present. A count
 * well over the server's own limit is ignored.
 */
function counts(s: SteamServer) {
  const k = keywords(s.gametype);
  const max = Math.max(0, k.maxPlayers ?? s.max_players ?? 0);
  const players = k.players !== null && !(max && k.players > max + 8) ? k.players : humans(s);
  return { players, maxPlayers: max };
}

const isListed = (s: SteamServer) => isValid(s) && !/^\s*facepunch\b/i.test(s.name ?? "");

function toSummary(s: SteamServer): Omit<ServerSummary, "rank"> {
  const map = cleanText(s.map).slice(0, 40);
  const tags = keywords(s.gametype).tags;
  const region = REGIONS[s.region ?? -1] ?? "";
  return {
    id: idOf(s),
    name: (cleanText(s.name) || idOf(s)).slice(0, 120),
    description: [map, region].filter(Boolean).join(" · "),
    ...counts(s),
    gametype: tags.includes("modded") ? "Modded" : tags.includes("vanilla") ? "Vanilla" : "",
    mapname: map,
    tags,
    locale: "",
    icon: null,
    boosts: 0,
    game: "rust",
  };
}

function parseList(list: SteamServer[]): Snapshot {
  const ranking = emptyRanking("rust", null);
  const online: OnlineMap = new Map();
  const busy: Omit<ServerSummary, "rank">[] = [];
  for (const s of list) {
    if (!isListed(s)) continue;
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

async function getRustRanking(): Promise<GameRanking> {
  "use cache";
  let list: SteamServer[];
  try {
    list = await fetchList(APP_ID);
  } catch (e) {
    cacheLife("seconds");
    return emptyRanking("rust", e instanceof Error ? e.message : String(e));
  }
  if (list.length === 0) {
    cacheLife("seconds");
    return emptyRanking("rust", "Steam returned no servers");
  }
  cacheLife({ stale: 60, revalidate: 180, expire: 3600 });
  return parseList(list).ranking;
}

async function getRustServer(id: string): Promise<ServerDetail | null> {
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
  if (!s || !isListed(s)) {
    cacheLife("seconds");
    return null;
  }
  cacheLife({ stale: 30, revalidate: 60, expire: 600 });

  const summary = toSummary(s);
  const k = keywords(s.gametype);
  const address = `${m[1]}:${s.gameport ?? Number(m[2])}`;
  const wiped = k.born ? new Date(k.born * 1000) : null;
  const wipedOn =
    wiped && wiped.getTime() > 0 && wiped.getTime() <= Date.now()
      ? wiped.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
      : null;
  const details: ServerDetail["details"] = [{ label: "Map", value: summary.mapname || "Unknown" }];
  if (wipedOn) details.push({ label: "Last wipe", value: wipedOn });
  if (k.queue) details.push({ label: "In queue", value: String(k.queue) });
  const region = REGIONS[s.region ?? -1];
  if (region) details.push({ label: "Region", value: region });
  details.push({ label: "Anti-cheat", value: s.secure ? "EAC on" : "EAC off" });
  if (s.os) details.push({ label: "Host OS", value: s.os === "l" ? "Linux" : "Windows" });

  return {
    ...summary,
    rank: 0,
    banner: null,
    owner: null,
    playerList: [],
    playerListNote: "Steam doesn’t publish player names for Rust servers.",
    details,
    highlight: wipedOn
      ? { label: "Last wipe", value: wipedOn.replace(/ \d{4}$/, ""), hint: summary.gametype || undefined }
      : { label: "Map", value: summary.mapname || "Unknown" },
    addons: null,
    connect: { label: "Join with Steam", href: `steam://run/${APP_ID}//+connect%20${address}` },
    address: { text: `client.connect ${address}`, copy: true },
    joinHint: "If the button doesn’t join the server, open Rust, press F1, paste this command and press Enter.",
    discord: null,
  };
}

export const rustProvider: GameProvider = {
  getRanking: () => getRustRanking(),
  getServer: (_game, id) => getRustServer(id),
  async getSnapshot() {
    try {
      const list = await fetchList(APP_ID);
      if (list.length === 0) throw new Error("Steam returned no servers");
      return parseList(list);
    } catch (e) {
      return { ranking: emptyRanking("rust", e instanceof Error ? e.message : String(e)), online: new Map() };
    }
  },
};
