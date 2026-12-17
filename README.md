# GGShard

Live rankings of community game servers for **RedM** (Red Dead Redemption 2) and **FiveM** (GTA V).

- Home page with the top 10 of each game and live player totals
- Full ranking per game (`/redm`, `/fivem`) with search, tag and language filters, and sorting
- A page per server (`/<game>/<id>`) with connect details, players, tags and resources.
  Old `/server/<cfx join code>` links redirect to the new address.

A user guide for visitors is at `/guide` (`src/app/guide/page.tsx`). Update it when features change.

Stats history needs the Supabase database (`POSTGRES_URL`). Each source is cached with `"use cache"` for a few minutes.

| Game | Source | Provider |
|---|---|---|
| RedM, FiveM | Public Cfx.re server list stream (protobuf) | `src/lib/providers/cfx.ts` |

## Reviews

Members can leave one review (1 to 5 stars and 20 to 1000 characters) on each server page, and edit or delete it.
The rules match boosting: Discord sign-in, an account at least 14 days old, membership of the GGShard Discord and not
banned, so reviews also need `DISCORD_BOT_TOKEN` and `DISCORD_GUILD_ID`. Each member can post up to 5 new reviews a
day. The limits are in `src/lib/reviews/config.ts`.

The table is in the `reviews` schema (`db/reviews.sql`, applied as migrations `member_reviews` and
`review_stats_rpc`). The home page shows the six newest reviews of ranked servers. Rows in the server lists show the average rating and review count.

## Reports

Signed-in members can report a server from its page. A reason of 10 to 500 characters is required. The rules match
reviewing (Discord sign-in, account age, Discord membership, not banned), with one open report per member per server
and up to 5 reports a day. The limits are in `src/lib/reports/config.ts`. Reports are only visible to admins, on
`/admin/reports`, where they can be resolved or dismissed. Admins can also have each new report posted to a Discord
channel by adding a webhook of type "Member reports" on the Discord alerts tab.

The table is in the `reports` schema (`db/reports.sql`, to be applied as migration `server_reports`).

## Server owners: claiming, badges and votes

Owners can claim their server's page from `/manage/<game>/<join code>` (linked as "Own this server? Claim it" on every
server page). They prove control by adding `sets ggshard_verify "<code>"` to `server.cfg`; the code shows up in the
server's public convars, which `fetchServerVars()` in `src/lib/providers/cfx.ts` reads fresh. A verified owner gets a
badge and can set the description, Discord invite, website, banner, framework, play style, whitelist and voice
details (these override what the server list says, see `applyProfile()` in `src/lib/claims/queries.ts`). Showing the
code also takes a page over from an earlier owner.

| What | Where |
|---|---|
| Claim and manage page | `src/app/manage/[game]/[id]/page.tsx`, actions in `src/lib/claims/actions.ts` |
| Live SVG badge | `/badge/<game>/<join code>.svg` (`src/app/badge/…`, drawn by `src/lib/badge.ts`) |
| Iframe widget with a Join button | `/embed/<game>/<join code>[?theme=light]`. The only pages other sites may frame (`next.config.ts`) |
| Vote webhook | Each boost of a claimed server is POSTed to the owner's URL (`src/lib/claims/webhook.ts`), or posted as a message when it is a Discord webhook. Signed with `X-GGShard-Signature` (HMAC-SHA256 of `<timestamp>.<body>`) |
| Vote API | `GET /api/v1/votes/<discord id>` with `Authorization: Bearer <api key>` (`src/app/api/v1/votes/…`) |

Webhook URLs are owner-supplied, so `assertSafeWebhookUrl()` only allows public `https://` hosts (no IPs, local names or
private DNS results) and the request never follows redirects. The webhook URL, signing secret and API key hash are
never sent to visitors; the public `server_profiles` function returns only the display fields.

The tables are in the `claims` schema (`db/claims.sql`, applied as migration `server_claims`). If it is missing, until it is
applied the site works as before: no profiles, and the manage page says claiming isn't available yet.

## Filters and landing pages

`src/lib/server-meta.ts` reads each server's framework (RSG, VORP, QBCore, ESX…), play style and whitelist status from
its tags, name and description, and owners can correct it. The game pages filter on them, plus "New this week" (servers
that entered the ranking in the last 7 days, shown once there is more than a week of history).

`/<game>/servers/<category>` pages (`src/lib/categories.ts`) are indexable lists by language, framework, play style and
whitelist. They are linked under each ranking and listed in the sitemap, and stay `noindex` until they have
`MIN_INDEXED` servers. `/rising` shows the fastest growing and newest servers.

## Adding a game

1. Add the game's id and metadata (name, accent colour, data source) to `src/lib/games.ts`.
2. Write a provider in `src/lib/providers/` that implements `GameProvider` from `providers/types.ts`:
   `getRanking(game)` returns the top servers mapped to `ServerSummary`, and `getServer(game, id)` returns a
   `ServerDetail` (connect link or address, details rows, resources). Server ids must be URL-safe.
3. Register it in the `PROVIDERS` map in `src/lib/servers.ts`.

Navigation, the home page, the game pages and server pages all pick the new game up from that list.

## Boosting and Discord

To boost, a visitor must be signed in with Discord **and** be a member of the GGShard Discord server
(`DISCORD_URL` in `src/lib/site.ts`). The server checks this through a Discord bot, so set these in Vercel:

| Variable | Value |
|---|---|
| `DISCORD_BOT_TOKEN` | Token of a bot that has joined the server (no permissions or privileged intents needed). Keep it secret |
| `DISCORD_GUILD_ID` | The server's ID (Discord: enable Developer Mode, right-click the server, Copy Server ID) |

Until both are set, nobody can boost.

## Admin area

`/admin` is for admins only (everyone else gets a 404). Sign in with Discord, then use **Admin** in the account menu.

| Page | What it does |
|---|---|
| Overview | Member and boost totals, most boosted servers |
| Boosts and members | Remove boosts, ban or unban people from boosting |
| Reports | Read member reports of servers (with their reasons) and resolve or dismiss them |
| Reviews | Hide, unhide or delete member reviews |
| Servers | Hide servers from the site, or feature them on their game page |
| Announcement | Switch a site-wide banner on or off |
| Discord alerts | Add Discord webhooks that post a message for each boost or each member report, for all games or one game per channel |
| Admins and log | Who has access, and every admin action. Only the owner can add or remove admins |

The tables are in the `site_admin` schema (`db/admin.sql`, applied as migration `site_admin`). On a new database, run
that file and change the Discord ID at the bottom to the owner's. Hidden and featured servers and the banner can take up
to a minute to show for everyone. Hidden servers are still counted in the game's player totals and stats history.

## SEO

Every page sets its own title, description, canonical URL and Open Graph/Twitter tags through `pageMetadata()` in
`src/lib/site.ts`. Link-preview images are generated by the `opengraph-image.tsx` files (site, each game, and a
live card per server). `sitemap.xml` lists the home page, game pages and every ranked server, and is rebuilt hourly. It has no
`lastModified` dates, because page changes aren't tracked. Each ranking also has plain numbered pages
(`/<game>/page/<n>`, 50 servers each) so crawlers can reach every server. Addresses of removed games (DayZ, 7 Days to
Die, Rust, Valheim) redirect to the home page (`next.config.ts`).
Pages carry JSON-LD (breadcrumbs, ranked lists, `GameServer`). The category pages are in the sitemap too.

The site lives at `https://ggshard.com` (`PRODUCTION_URL` in `src/lib/site.ts`). Production builds use it for every
absolute URL (canonical, Open Graph, sitemap, robots.txt, JSON-LD); `NEXT_PUBLIC_SITE_URL` overrides it. The old
`community-servers.vercel.app` address 308-redirects to ggshard.com (`next.config.ts`). In Vercel, `www.ggshard.com`
should redirect to `ggshard.com`, not the other way round. Only production
deployments are indexable: previews and local builds send `noindex` and a `Disallow: /` robots.txt.

## Develop

```bash
npm install
npm run dev
```

Deploys to Vercel as a standard Next.js app.
