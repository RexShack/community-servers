# Server Ranks

Live rankings of community game servers for **RedM** (Red Dead Redemption 2), **FiveM** (GTA V) and **DayZ**.

- Home page with the top 10 of each game and live player totals
- Full ranking per game (`/redm`, `/fivem`, `/dayz`) with search, tag and language filters, and sorting
- A page per server (`/<game>/<id>`) with connect details, players, tags and resources or mods.
  Old `/server/<cfx join code>` links redirect to the new address.
- JSON API at `/api/servers` (all games) or `/api/servers?game=redm|fivem|dayz`

Nothing needs a database or environment variables. Each source is cached with `"use cache"` for a few minutes.

| Game | Source | Provider |
|---|---|---|
| RedM, FiveM | Public Cfx.re server list stream (protobuf) | `src/lib/providers/cfx.ts` |
| DayZ | Public [DZSA Launcher](https://dayzsalauncher.com) server list, no API key. Official and passworded servers are left out | `src/lib/providers/dayz.ts` |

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
