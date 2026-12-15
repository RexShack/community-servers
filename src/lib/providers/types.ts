import type { GameId } from "../games";
import type { GameRanking, ServerDetail } from "../types";

/**
 * A data source for one or more games. Implementations cache their own fetches with "use cache"
 * and must never throw: return a ranking with `error` set, or null for a missing server.
 */
export type GameProvider = {
  getRanking(game: GameId): Promise<GameRanking>;
  getServer(game: GameId, id: string): Promise<ServerDetail | null>;
  /**
   * A fresh, uncached read for the stats collector: the ranking plus every server that is online
   * right now (with or without players), so history can tell "quiet" from "offline".
   */
  getSnapshot(game: GameId): Promise<Snapshot>;
};

export type OnlineMap = Map<string, { players: number; maxPlayers: number }>;
export type Snapshot = { ranking: GameRanking; online: OnlineMap };

/** How many servers each ranking keeps. */
export const TOP_N = 300;
