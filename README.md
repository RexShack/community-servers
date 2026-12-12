# Server Ranks

Live rankings of community game servers for **RedM** (Red Dead Redemption 2) and **FiveM** (GTA V).

- Home page with the top 10 of each game and live player totals
- Full ranking per game (`/redm`, `/fivem`) with search, tag filters and sorting by players, fullness or boosts
- A page per server (`/server/<join code>`) with banner, connect button, player list, tags and resources
- JSON API at `/api/servers?game=redm|fivem`

Data comes from the public Cfx.re server list stream, decoded in `src/lib/proto.ts` and cached with
`"use cache"` for a few minutes (`src/lib/servers.ts`). Nothing needs a database or environment variables.

## Develop

```bash
npm install
npm run dev
```

Deploys to Vercel as a standard Next.js app.
