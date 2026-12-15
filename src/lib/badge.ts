// The live status badge and widget that server owners put on their own sites.
import { GAMES, type GameId } from "./games";
import { getRanking, getServer } from "./servers";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export type LiveStatus =
  | { online: true; name: string; players: number; maxPlayers: number; rank: number | null; icon: string | null; connect: string | null }
  | { online: false };

/** Live numbers for one server, from the cached ranking and server lookups. */
export async function getLiveStatus(game: GameId, id: string): Promise<LiveStatus> {
  const [server, ranking] = await Promise.all([getServer(game, id), getRanking(game)]);
  if (!server) return { online: false };
  const rank = ranking.servers.find((s) => s.id === server.id)?.rank ?? null;
  return {
    online: true,
    name: server.name,
    players: server.players,
    maxPlayers: server.maxPlayers,
    rank,
    icon: server.icon,
    connect: server.connect?.href ?? null,
  };
}

/** Approximate width of 11px Verdana text, good enough to size the two halves of the badge. */
const textWidth = (s: string) => Math.ceil(s.length * 6.3) + 12;

/** A flat two-part badge: "GGShard RedM | 42/64 online #3". */
export function badgeSvg(game: GameId, status: LiveStatus): string {
  const label = `GGShard ${GAMES[game].name}`;
  const value = status.online
    ? `${status.players}${status.maxPlayers ? `/${status.maxPlayers}` : ""} online${status.rank ? ` #${status.rank}` : ""}`
    : "offline";
  const color = status.online ? "#15803d" : "#57534e";
  const lw = textWidth(label);
  const vw = textWidth(value);
  const w = lw + vw;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="20" role="img" aria-label="${esc(`${label}: ${value}`)}">
<title>${esc(`${label}: ${value}`)}</title>
<linearGradient id="s" x2="0" y2="100%"><stop offset="0" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-opacity=".12"/></linearGradient>
<clipPath id="r"><rect width="${w}" height="20" rx="3" fill="#fff"/></clipPath>
<g clip-path="url(#r)"><rect width="${lw}" height="20" fill="#1c1917"/><rect x="${lw}" width="${vw}" height="20" fill="${color}"/><rect width="${w}" height="20" fill="url(#s)"/></g>
<g fill="#fff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="11">
<text x="${lw / 2}" y="14">${esc(label)}</text><text x="${lw + vw / 2}" y="14">${esc(value)}</text></g></svg>`;
}

/** A small self-contained page for an <iframe>: live players, rank and a Join button. */
export function widgetHtml(game: GameId, id: string, status: LiveStatus, pageUrl: string, light: boolean): string {
  const g = GAMES[game];
  const online = status.online;
  const name = online ? status.name : "Server offline";
  const players = online ? `${status.players}${status.maxPlayers ? ` / ${status.maxPlayers}` : ""}` : "—";
  const sub = online ? `${g.name}${status.rank ? ` · #${status.rank} on GGShard` : ""}` : g.name;
  const icon = online && status.icon ? `<img src="${esc(status.icon)}" alt="" width="48" height="48" referrerpolicy="no-referrer">` : `<span class="ph"></span>`;
  const join = online && status.connect ? `<a class="btn" href="${esc(status.connect)}" target="_top">Join server</a>` : "";
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>${esc(name)} · GGShard</title>
<style>
:root{--bg:${light ? "#fafaf9" : "#1c1917"};--fg:${light ? "#1c1917" : "#fafaf9"};--muted:${light ? "#57534e" : "#a8a29e"};--line:${light ? "#d6d3d1" : "#44403c"};--accent:${g.accent}}
*{box-sizing:border-box}html,body{margin:0;height:100%}
body{font:14px/1.35 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:var(--bg);color:var(--fg)}
.card{display:flex;flex-direction:column;gap:10px;height:100%;padding:12px 14px;border:1px solid var(--line);border-radius:10px;border-top:3px solid var(--accent)}
.top{display:flex;align-items:center;gap:10px;min-width:0}
.top img,.ph{width:44px;height:44px;border-radius:8px;flex:none;background:var(--line);object-fit:cover}
.name{display:block;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--fg);text-decoration:none}
.sub{display:block;font-size:12px;color:var(--muted)}
.row{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:auto}
.n{font-size:22px;font-weight:700;font-variant-numeric:tabular-nums}.n small{font-size:12px;font-weight:400;color:var(--muted)}
.dot{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px;background:${online ? "#22c55e" : "#78716c"}}
.btn{padding:7px 14px;border-radius:7px;background:var(--accent);color:#fff;font-weight:600;text-decoration:none;white-space:nowrap}
.by{font-size:11px;color:var(--muted);text-decoration:none}
</style></head><body>
<div class="card">
<div class="top">${icon}<span style="min-width:0"><a class="name" href="${esc(pageUrl)}" target="_blank" rel="noopener">${esc(name)}</a><span class="sub">${esc(sub)}</span></span></div>
<div class="row"><span class="n"><span class="dot"></span>${esc(players)} <small>${online ? "online" : ""}</small></span>${join}</div>
<a class="by" href="${esc(pageUrl)}" target="_blank" rel="noopener">Tracked on GGShard</a>
</div></body></html>`;
}
