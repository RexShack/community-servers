# Server Ranks

Live rankings of community game servers for **RedM** (Red Dead Redemption 2), **FiveM** (GTA V), **DayZ** and **7 Days to Die**.

- Home page with the top 10 of each game and live player totals
- Full ranking per game (`/redm`, `/fivem`, `/dayz`, `/7dtd`) with search, tag and language filters, and sorting
- A page per server (`/<game>/<id>`) with connect details, players, tags and resources or mods.
  Old `/server/<cfx join code>` links redirect to the new address.
- JSON API at `/api/servers` (all games) or `/api/servers?game=redm|fivem|dayz|7dtd`

7 Days to Die needs a free Steam Web API key in `STEAM_API_KEY` (get one at https://steamcommunity.com/dev/apikey); without it that game shows as unavailable and the rest works. Stats history needs the Supabase database (`POSTGRES_URL`). Each source is cached with `"use cache"` for a few minutes.

| Game | Source | Provider |
|---|---|---|
| RedM, FiveM | Public Cfx.re server list stream (protobuf) | `src/lib/providers/cfx.ts` |
| DayZ | Public [DZSA Launcher](https://dayzsalauncher.com) server list, no API key. Official and passworded servers are left out | `src/lib/providers/dayz.ts` |
| 7 Days to Die | Steam master server via the Steam Web API (`IGameServersService/GetServerList`, app 251570). Needs `STEAM_API_KEY`. There are no official servers. Steam has no password flag for this game, so passworded servers stay in. Servers with players and empty servers are fetched separately because Steam caps a reply at 10,000. Player counts exclude bots | `src/lib/providers/7dtd.ts` |

## Adding a game

1. Add the game's id and metadata (name, accent colour, data source) to `src/lib/games.ts`.
2. Write a provider in `src/lib/providers/` that implements `GameProvider` from `providers/types.ts`:
   `getRanking(game)` returns the top servers mapped to `ServerSummary`, and `getServer(game, id)` returns a
   `ServerDetail` (connect link or address, details rows, mods/resources). Server ids must be URL-safe.
3. Register it in the `PROVIDERS` map in `src/lib/servers.ts`.

Navigation, the home page, the game pages, server pages and the API all pick the new game up from that list.

## Develop

```bash
npm install
npm run dev
```

Deploys to Vercel as a standard Next.js app.
