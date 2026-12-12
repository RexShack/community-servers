export type GameId = "redm" | "fivem";

export const GAMES: Record<
  GameId,
  { id: GameId; name: string; title: string; gamename: string; protocol: string; accent: string }
> = {
  redm: {
    id: "redm",
    name: "RedM",
    title: "Red Dead Redemption 2",
    gamename: "rdr3",
    protocol: "redm",
    accent: "#c2410c",
  },
  fivem: {
    id: "fivem",
    name: "FiveM",
    title: "Grand Theft Auto V",
    gamename: "gta5",
    protocol: "fivem",
    accent: "#f59e0b",
  },
};

export const GAME_IDS = Object.keys(GAMES) as GameId[];

export function isGameId(v: string): v is GameId {
  return v in GAMES;
}
