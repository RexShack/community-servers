// Which provider serves which game. Add a line here when you add a game to src/lib/games.ts.
import { GAME_IDS, type GameId } from "./games";
import type { GameRanking, ServerDetail } from "./types";
import { getServerFlags } from "./site-content/queries";
import type { GameProvider, Snapshot } from "./providers/types";
import { cfxProvider } from "./providers/cfx";
import { dayzProvider } from "./providers/dayz";
import { sdtdProvider } from "./providers/7dtd";
import { rustProvider } from "./providers/rust";
import { valheimProvider } from "./providers/valheim";

export type { GameRanking, ServerDetail, ServerSummary } from "./types";
export { TOP_N } from "./providers/types";

const PROVIDERS: Record<GameId, GameProvider> = {
  redm: cfxProvider,
  fivem: cfxProvider,
  dayz: dayzProvider,
  "7dtd": sdtdProvider,
  rust: rustProvider,
  valheim: valheimProvider,
};

/** The ranking as the data source has it, including hidden servers. For /admin only. */
export function getUnmoderatedRanking(game: GameId): Promise<GameRanking> {
  return PROVIDERS[game].getRanking(game);
}

/** Live ranking for one game, without hidden servers. Never throws: check `error`. */
export async function getRanking(game: GameId): Promise<GameRanking> {
  const [ranking, flags] = await Promise.all([getUnmoderatedRanking(game), getServerFlags(game)]);
  if (!flags.hidden.length && !flags.featured.length) return ranking;
  const hidden = new Set(flags.hidden);
  const featured = new Set(flags.featured);
  const servers = ranking.servers
    .filter((s) => !hidden.has(s.id))
    .map((s, i) => ({ ...s, rank: i + 1, featured: featured.has(s.id) }));
  return { ...ranking, servers };
}

/** Every game's ranking, fetched in parallel. */
export async function getAllRankings(): Promise<Record<GameId, GameRanking>> {
  const list = await Promise.all(GAME_IDS.map((g) => getRanking(g)));
  return Object.fromEntries(list.map((r) => [r.game, r])) as Record<GameId, GameRanking>;
}

/** One server, or null when it's offline or hidden. */
export async function getServer(game: GameId, id: string): Promise<ServerDetail | null> {
  const [server, flags] = await Promise.all([PROVIDERS[game].getServer(game, id), getServerFlags(game)]);
  return server && !flags.hidden.includes(server.id) ? server : null;
}

/** Uncached ranking plus every online server, for the stats collector. */
export function getSnapshot(game: GameId): Promise<Snapshot> {
  return PROVIDERS[game].getSnapshot(game);
}
