/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getRankings, getServer } from "@/lib/servers";
import { GAMES } from "@/lib/games";
import { formatNumber } from "@/lib/format";
import { ServerIcon } from "@/components/server-icon";
import { PlayerBar } from "@/components/player-bar";

export async function generateMetadata({ params }: PageProps<"/server/[id]">): Promise<Metadata> {
  const { id } = await params;
  const server = await getServer(id);
  if (!server) return { title: "Server not found" };
  return {
    title: server.name,
    description: server.description || `${server.name} on ${GAMES[server.game].name}`,
  };
}

export default function ServerPage({ params }: PageProps<"/server/[id]">) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-surface" />}>
        <ServerDetails params={params} />
      </Suspense>
    </div>
  );
}

async function ServerDetails({ params }: { params: PageProps<"/server/[id]">["params"] }) {
  const { id } = await params;
  const [server, rankings] = await Promise.all([getServer(id), getRankings()]);
  if (!server) notFound();
  const game = GAMES[server.game];
  const rank = rankings.servers[server.game].find((s) => s.id === server.id)?.rank;
  const joinUrl = `https://cfx.re/join/${server.id}`;
  const launchUrl = `${game.protocol}://connect/cfx.re/join/${server.id}`;
  const discord = server.vars.discord || server.vars.Discord || "";
  const discordUrl = /^(https:\/\/)?(discord\.gg|discord\.com\/invite)\/[\w-]+$/i.test(discord)
    ? discord.startsWith("http")
      ? discord
      : `https://${discord}`
    : null;

  return (
    <article>
      <Link href={`/${server.game}`} className="text-sm text-muted hover:text-foreground">
        ← Top {game.name} servers
      </Link>

      <div className="mt-4 overflow-hidden rounded-2xl border border-border bg-surface">
        {server.banner && (
          <img
            src={server.banner}
            alt=""
            className="max-h-56 w-full object-cover"
            referrerPolicy="no-referrer"
            loading="lazy"
          />
        )}
        <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-6">
          <ServerIcon src={server.icon} name={server.name} size={72} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded px-2 py-0.5 font-medium text-black" style={{ background: game.accent }}>
                {game.name}
              </span>
              {rank && <span className="rounded bg-surface-2 px-2 py-0.5 text-muted">Rank #{rank}</span>}
              {server.boosts > 0 && (
                <span className="rounded bg-surface-2 px-2 py-0.5 text-muted">▲ {server.boosts} boosts</span>
              )}
              {server.locale && <span className="rounded bg-surface-2 px-2 py-0.5 text-muted">{server.locale}</span>}
            </div>
            <h1 className="mt-2 text-2xl font-semibold sm:text-3xl">{server.name}</h1>
            {server.description && <p className="mt-1 text-muted">{server.description}</p>}
          </div>
          <div className="flex w-full flex-col gap-2 sm:w-56">
            <PlayerBar players={server.players} max={server.maxPlayers} color={game.accent} />
            <a
              href={launchUrl}
              className="mt-2 rounded-lg bg-accent px-4 py-2.5 text-center font-medium text-black hover:brightness-110"
            >
              Connect in {game.name}
            </a>
            <a
              href={joinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg border border-border px-4 py-2 text-center text-sm hover:border-muted"
            >
              cfx.re/join/{server.id}
            </a>
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-3">
        <section className="rounded-2xl border border-border bg-surface/60 p-5 md:col-span-2">
          <h2 className="font-semibold">Players online ({formatNumber(server.playerList.length || server.players)})</h2>
          {server.playerList.length > 0 ? (
            <ul className="mt-3 grid grid-cols-1 gap-x-4 gap-y-1 text-sm sm:grid-cols-2">
              {server.playerList.slice(0, 200).map((p, i) => (
                <li key={`${p.name}-${i}`} className="flex justify-between gap-2 border-b border-border/50 py-1">
                  <span className="truncate">{p.name || "Unnamed"}</span>
                  <span className="shrink-0 font-mono text-xs text-muted">{p.ping} ms</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-muted">This server doesn&apos;t share its player list.</p>
          )}
        </section>

        <aside className="flex flex-col gap-6">
          <section className="rounded-2xl border border-border bg-surface/60 p-5 text-sm">
            <h2 className="font-semibold">Details</h2>
            <dl className="mt-3 flex flex-col gap-2">
              {server.gametype && <Row label="Game mode" value={server.gametype} />}
              {server.mapname && <Row label="Map" value={server.mapname} />}
              {server.vars.sv_enforceGameBuild && <Row label="Game build" value={server.vars.sv_enforceGameBuild} />}
              {server.vars.onesync_enabled && <Row label="OneSync" value={server.vars.onesync_enabled === "true" ? "On" : "Off"} />}
              {server.owner && (
                <div className="flex justify-between gap-2">
                  <dt className="text-muted">Owner</dt>
                  <dd className="truncate">
                    {server.owner.profile ? (
                      <a href={server.owner.profile} target="_blank" rel="noopener noreferrer nofollow" className="hover:underline">
                        {server.owner.name}
                      </a>
                    ) : (
                      server.owner.name
                    )}
                  </dd>
                </div>
              )}
              <Row label="Resources" value={formatNumber(server.resources.length)} />
            </dl>
            {discordUrl && (
              <a
                href={discordUrl}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="mt-4 block rounded-lg border border-border py-2 text-center hover:border-muted"
              >
                Join their Discord
              </a>
            )}
          </section>

          {server.tags.length > 0 && (
            <section className="rounded-2xl border border-border bg-surface/60 p-5">
              <h2 className="text-sm font-semibold">Tags</h2>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {server.tags.map((t) => (
                  <span key={t} className="rounded-full border border-border px-2.5 py-1 text-xs text-muted">
                    #{t}
                  </span>
                ))}
              </div>
            </section>
          )}
        </aside>
      </div>

      {server.resources.length > 0 && (
        <details className="mt-6 rounded-2xl border border-border bg-surface/60 p-5">
          <summary className="cursor-pointer text-sm font-semibold">
            Resources ({formatNumber(server.resources.length)})
          </summary>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {server.resources.map((r) => (
              <span key={r} className="rounded bg-surface-2 px-2 py-0.5 font-mono text-xs text-muted">
                {r}
              </span>
            ))}
          </div>
        </details>
      )}
    </article>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-2">
      <dt className="text-muted">{label}</dt>
      <dd className="truncate text-right">{value}</dd>
    </div>
  );
}
