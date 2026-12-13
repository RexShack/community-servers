// Which provider serves which game. Add a line here when you add a game to src/lib/games.ts.
import { GAME_IDS, type GameId } from "./games";
import type { GameRanking, ServerDetail } from "./types";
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

/** Live ranking for one game. Never throws: check `error`. */
export function getRanking(game: GameId): Promise<GameRanking> {
  return PROVIDERS[game].getRanking(game);
}

/** Every game's ranking, fetched in parallel. */
export async function getAllRankings(): Promise<Record<GameId, GameRanking>> {
  const list = await Promise.all(GAME_IDS.map((g) => getRanking(g)));
  return Object.fromEntries(list.map((r) => [r.game, r])) as Record<GameId, GameRanking>;
}

export function getServer(game: GameId, id: string): Promise<ServerDetail | null> {
  return PROVIDERS[game].getServer(game, id);
}

/** Uncached ranking plus every online server, for the stats collector. */
export function getSnapshot(game: GameId): Promise<Snapshot> {
  return PROVIDERS[game].getSnapshot(game);
}
