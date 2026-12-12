import type { GameId } from "../games";
import type { GameRanking, ServerDetail } from "../types";

/**
 * A data source for one or more games. Implementations cache their own fetches with "use cache"
 * and must never throw: return a ranking with `error` set, or null for a missing server.
 */
export type GameProvider = {
  getRanking(game: GameId): Promise<GameRanking>;
  getServer(game: GameId, id: string): Promise<ServerDetail | null>;
};

/** How many servers each ranking keeps. */
export const TOP_N = 300;
