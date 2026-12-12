/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getRankings, getServer } from "@/lib/servers";
import { GAMES } from "@/lib/games";
import { formatNumber, langName, langOf } from "@/lib/format";
import { ServerIcon } from "@/components/server-icon";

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
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <Suspense fallback={<div className="h-72 animate-pulse rounded-xl border border-border bg-surface" />}>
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

  const fill = server.maxPlayers > 0 ? Math.round((server.players / server.maxPlayers) * 100) : null;
  const lang = langName(langOf(server.locale));

  return (
    <article>
      <nav className="text-sm text-muted">
        <Link href="/" className="hover:text-foreground">Overview</Link>
        <span className="mx-2 text-subtle">/</span>
        <Link href={`/${server.game}`} className="hover:text-foreground">{game.name}</Link>
        <span className="mx-2 text-subtle">/</span>
        <span className="text-foreground">{server.name}</span>
      </nav>

      <div className="mt-5 overflow-hidden rounded-xl border border-border bg-surface">
        {server.banner ? (
          <img
            src={server.banner}
            alt=""
            className="aspect-[4/1] max-h-52 w-full object-cover"
            referrerPolicy="no-referrer"
            loading="lazy"
          />
        ) : (
          <div
            className="h-20 w-full"
            style={{ background: `linear-gradient(120deg, ${game.accent}33, transparent 70%)` }}
          />
        )}
        <div className="flex flex-col gap-6 p-5 sm:p-6 md:flex-row md:items-start">
          <div className="-mt-12 shrink-0 rounded-xl border-4 border-surface bg-surface">
            <ServerIcon src={server.icon} name={server.name} size={80} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface-2 px-2 py-0.5 text-muted">
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: game.accent }} />
                {game.name}
              </span>
              {lang && <span className="rounded-md border border-border bg-surface-2 px-2 py-0.5 text-muted">{lang}</span>}
              <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface-2 px-2 py-0.5 text-muted">
                <span className="live-dot h-1.5 w-1.5 rounded-full bg-live" />
                Online
              </span>
            </div>
            <h1 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">{server.name}</h1>
            {server.description && <p className="mt-1.5 max-w-2xl text-muted">{server.description}</p>}
          </div>
          <div className="flex w-full flex-col gap-2 md:w-60">
            <a
              href={launchUrl}
              className="rounded-lg bg-foreground px-4 py-2.5 text-center text-sm font-medium text-background transition hover:bg-white"
            >
              Connect in {game.name}
            </a>
            <a
              href={joinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg border border-border-strong px-4 py-2.5 text-center font-mono text-xs text-muted transition hover:bg-surface-2 hover:text-foreground"
            >
              cfx.re/join/{server.id}
            </a>
            {discordUrl && (
              <a
                href={discordUrl}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="rounded-lg border border-border-strong px-4 py-2.5 text-center text-sm text-muted transition hover:bg-surface-2 hover:text-foreground"
              >
                Discord ↗
              </a>
            )}
          </div>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border md:grid-cols-4">
        <Stat label="Players online" value={formatNumber(server.players)} />
        <Stat label="Capacity" value={server.maxPlayers ? formatNumber(server.maxPlayers) : "—"} hint={fill !== null ? `${fill}% full` : undefined} />
        <Stat label={`${game.name} rank`} value={rank ? `#${rank}` : "—"} hint={rank ? "By players online" : "Outside the top 300"} />
        <Stat label="Boosts" value={formatNumber(server.boosts)} hint="Cfx.re upvote power" />
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-3">
        <section className="overflow-hidden rounded-xl border border-border bg-surface md:col-span-2">
          <header className="flex items-center justify-between border-b border-border px-5 py-3.5">
            <h2 className="text-sm font-semibold">Players online</h2>
            <span className="font-mono text-xs text-muted">{formatNumber(server.playerList.length || server.players)}</span>
          </header>
          {server.playerList.length > 0 ? (
            <ul className="grid max-h-[28rem] grid-cols-1 overflow-y-auto text-sm sm:grid-cols-2">
              {server.playerList.slice(0, 300).map((p, i) => (
                <li key={`${p.name}-${i}`} className="flex justify-between gap-2 border-b border-border/60 px-5 py-2">
                  <span className="truncate">{p.name || "Unnamed"}</span>
                  <span className="shrink-0 font-mono text-xs text-subtle">{p.ping} ms</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 py-10 text-center text-sm text-muted">This server doesn&apos;t share its player list.</p>
          )}
        </section>

        <aside className="flex flex-col gap-6">
          <section className="overflow-hidden rounded-xl border border-border bg-surface text-sm">
            <header className="border-b border-border px-5 py-3.5">
              <h2 className="font-semibold">Details</h2>
            </header>
            <dl className="divide-y divide-border">
              {server.gametype && <Row label="Game mode" value={server.gametype} />}
              {server.mapname && <Row label="Map" value={server.mapname} />}
              {server.vars.sv_enforceGameBuild && <Row label="Game build" value={server.vars.sv_enforceGameBuild} />}
              {server.vars.onesync_enabled && (
                <Row label="OneSync" value={server.vars.onesync_enabled === "true" ? "Enabled" : "Disabled"} />
              )}
              {server.owner && (
                <div className="flex justify-between gap-3 px-5 py-2.5">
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
          </section>

          {server.tags.length > 0 && (
            <section className="overflow-hidden rounded-xl border border-border bg-surface">
              <header className="border-b border-border px-5 py-3.5">
                <h2 className="text-sm font-semibold">Tags</h2>
              </header>
              <div className="flex flex-wrap gap-1.5 p-5">
                {server.tags.map((t) => (
                  <span key={t} className="rounded-md border border-border bg-surface-2 px-2 py-1 text-xs text-muted">
                    {t}
                  </span>
                ))}
              </div>
            </section>
          )}
        </aside>
      </div>

      {server.resources.length > 0 && (
        <details className="group mt-6 overflow-hidden rounded-xl border border-border bg-surface">
          <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-3.5 text-sm font-semibold">
            <span>Resources</span>
            <span className="font-mono text-xs font-normal text-muted">
              {formatNumber(server.resources.length)} <span className="ml-1 inline-block transition group-open:rotate-180">▾</span>
            </span>
          </summary>
          <div className="flex flex-wrap gap-1.5 border-t border-border p-5">
            {server.resources.map((r) => (
              <span key={r} className="rounded border border-border bg-surface-2 px-2 py-0.5 font-mono text-xs text-muted">
                {r}
              </span>
            ))}
          </div>
        </details>
      )}
    </article>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="bg-surface px-5 py-4">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums tracking-tight">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-subtle">{hint}</p>}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3 px-5 py-2.5">
      <dt className="text-muted">{label}</dt>
      <dd className="truncate text-right">{value}</dd>
    </div>
  );
}
