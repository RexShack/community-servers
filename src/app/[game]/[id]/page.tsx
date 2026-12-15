/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getRanking, getServer, TOP_N } from "@/lib/servers";
import { GAMES, isGameId } from "@/lib/games";
import { formatNumber, langName, langOf } from "@/lib/format";
import { ServerIcon } from "@/components/server-icon";
import { CopyButton } from "@/components/copy-button";
import { ServerHistory } from "@/components/server-history";
import { BoostPanel, BoostPanelFallback } from "@/components/boost-panel";
import { ReportSection } from "@/components/report-section";
import { Reviews } from "@/components/reviews";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { ShareEmbed } from "@/components/share-embed";
import { ManageLink } from "@/components/manage-link";
import { frameworkLabel, styleLabel } from "@/lib/server-meta";
import { JsonLd } from "@/components/json-ld";
import { absoluteUrl, clip, pageMetadata } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/[game]/[id]">): Promise<Metadata> {
  const { game, id } = await params;
  if (!isGameId(game)) return {};
  const server = await getServer(game, decodeURIComponent(id));
  if (!server) return { title: "Server not found", robots: { index: false } };
  const g = GAMES[server.game];
  const status = `${formatNumber(server.players)}${server.maxPlayers ? `/${formatNumber(server.maxPlayers)}` : ""} players online`;
  const about = server.description ? `${server.description.replace(/\s+/g, " ").trim()}. ` : "";
  return pageMetadata({
    title: `${clip(server.name, 60)} · ${g.name} server`,
    description: clip(`${about}${server.name} is a ${g.title} (${g.name}) community server with ${status}. See player history, rank and how to join.`),
    path: `/${server.game}/${server.id}`,
  });
}

export default function ServerPage({ params }: PageProps<"/[game]/[id]">) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <Suspense fallback={<div className="h-72 animate-pulse rounded-xl border border-border bg-surface" />}>
        <ServerDetails params={params} />
      </Suspense>
    </div>
  );
}

async function ServerDetails({ params }: { params: PageProps<"/[game]/[id]">["params"] }) {
  const { game: gameId, id } = await params;
  if (!isGameId(gameId)) notFound();
  const [server, ranking] = await Promise.all([getServer(gameId, decodeURIComponent(id)), getRanking(gameId)]);
  if (!server) notFound();
  const game = GAMES[server.game];
  const rank = ranking.servers.find((s) => s.id === server.id)?.rank;
  const fill = server.maxPlayers > 0 ? Math.round((server.players / server.maxPlayers) * 100) : null;
  const lang = langName(langOf(server.locale));
  const secondary =
    "rounded-lg border border-border-strong px-4 py-2.5 text-center text-sm text-muted transition hover:bg-surface-2 hover:text-foreground";

  const url = absoluteUrl(`/${server.game}/${server.id}`);
  const structured = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Overview", item: absoluteUrl("/") },
        { "@type": "ListItem", position: 2, name: `${game.name} servers`, item: absoluteUrl(`/${server.game}`) },
        { "@type": "ListItem", position: 3, name: server.name, item: url },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "GameServer",
      name: server.name,
      url,
      ...(server.description && { description: clip(server.description, 300) }),
      ...(server.icon && { image: server.icon }),
      game: { "@type": "VideoGame", name: game.title },
      playersOnline: server.players,
      serverStatus: "https://schema.org/Online",
    },
  ];

  return (
    <article>
      <JsonLd data={structured} />
      <Breadcrumbs
        items={[{ name: "Overview", href: "/" }, { name: game.name, href: `/${server.game}` }, { name: server.name }]}
      />

      <div className="panel-edge mt-5 overflow-hidden rounded-xl border border-border bg-surface">
        {server.banner ? (
          <img
            src={server.banner}
            alt={`${server.name} banner`}
            width={1200}
            height={300}
            className="aspect-[4/1] max-h-52 w-full object-cover"
            referrerPolicy="no-referrer"
            fetchPriority="high"
          />
        ) : (
          <div
            className="h-20 w-full"
            style={{ background: `linear-gradient(120deg, ${game.accent}33, transparent 70%)` }}
          />
        )}
        <div className="flex flex-col gap-6 p-5 sm:p-6 md:flex-row md:items-start">
          <div className="-mt-12 shrink-0 rounded-xl border-4 border-surface bg-surface">
            <ServerIcon src={server.icon} name={server.name} size={80} alt={`${server.name} logo`} priority />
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
              {server.verified && (
                <span className="rounded-md bg-live/15 px-2 py-0.5 font-medium text-live" title="The owner has proven they run this server">
                  ✓ Verified owner
                </span>
              )}
              {server.framework && <span className="rounded-md border border-border bg-surface-2 px-2 py-0.5 text-muted">{frameworkLabel(server.framework)}</span>}
              {server.styles?.map((s) => (
                <span key={s} className="rounded-md border border-border bg-surface-2 px-2 py-0.5 text-muted">{styleLabel(s)}</span>
              ))}
              {server.whitelist !== undefined && (
                <span className="rounded-md border border-border bg-surface-2 px-2 py-0.5 text-muted">{server.whitelist ? "Whitelisted" : "Open"}</span>
              )}
              {server.voice !== undefined && (
                <span className="rounded-md border border-border bg-surface-2 px-2 py-0.5 text-muted">{server.voice ? "Voice required" : "Voice optional"}</span>
              )}
            </div>
            <h1 className="mt-3 text-2xl font-bold sm:text-4xl">{server.name}</h1>
            {server.description && <p className="mt-1.5 max-w-2xl text-muted">{server.description}</p>}
          </div>
          <div className="flex w-full flex-col gap-2 md:w-64">
            {server.connect && (
              <a
                href={server.connect.href}
                className="shard btn-primary px-4 py-3 text-center text-sm transition"
              >
                {server.connect.label}
              </a>
            )}
            {server.address && (
              <CopyButton
                text={server.address}
                className="rounded-lg border border-border-strong px-4 py-2.5 text-center text-xs text-foreground transition hover:bg-surface-2"
              />
            )}
            {server.discord && (
              <a href={server.discord} target="_blank" rel="noopener noreferrer nofollow" className={secondary}>
                Discord ↗
              </a>
            )}
            {server.website && (
              <a href={server.website} target="_blank" rel="noopener noreferrer nofollow" className={secondary}>
                Website ↗
              </a>
            )}
          </div>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border md:grid-cols-4">
        <Stat label="Players online" value={formatNumber(server.players)} />
        <Stat label="Capacity" value={server.maxPlayers ? formatNumber(server.maxPlayers) : "—"} hint={fill !== null ? `${fill}% full` : undefined} />
        <Stat label={`${game.name} rank`} value={rank ? `#${rank}` : "—"} hint={rank ? "By players online" : `Outside the top ${TOP_N}`} />
        <Stat label="Map" value={server.mapname || "—"} />
      </div>

      <div className="mt-6">
        <Suspense fallback={<BoostPanelFallback />}>
          <BoostPanel game={server.game} id={server.id} />
        </Suspense>
      </div>

      <Suspense fallback={<div className="mt-6 h-80 animate-pulse rounded-xl border border-border bg-surface" />}>
        <ServerHistory game={server.game} id={server.id} rank={rank} />
      </Suspense>

      <div className="mt-6 grid gap-6 md:grid-cols-3">
        <section className="overflow-hidden rounded-xl border border-border bg-surface md:col-span-2">
          <header className="flex items-center justify-between border-b border-border px-5 py-3.5">
            <h2 className="text-sm font-semibold">Players online</h2>
            <span className="font-mono text-xs text-muted">{formatNumber(server.players)}{server.maxPlayers ? ` / ${formatNumber(server.maxPlayers)}` : ""}</span>
          </header>
          {server.playerList.length > 0 ? (
            <ul className="grid max-h-[28rem] grid-cols-1 overflow-y-auto text-sm sm:grid-cols-2">
              {server.playerList.slice(0, 300).map((p, i) => (
                <li key={`${p.name}-${i}`} className="flex justify-between gap-2 border-b border-border/60 px-5 py-2">
                  <span className="truncate">{p.name || "Unnamed"}</span>
                  {p.ping !== null && <span className="shrink-0 font-mono text-xs text-subtle">{p.ping} ms</span>}
                </li>
              ))}
            </ul>
          ) : (
            <div className="px-5 py-8">
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-semibold tabular-nums tracking-tight">{formatNumber(server.players)}</span>
                <span className="text-muted">
                  {server.maxPlayers ? `of ${formatNumber(server.maxPlayers)} slots in use` : "players online"}
                </span>
              </div>
              {fill !== null && (
                <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-surface-3">
                  <div className="h-full rounded-full" style={{ width: `${Math.min(100, fill)}%`, background: game.accent }} />
                </div>
              )}
              <p className="mt-4 text-sm text-muted">{server.playerListNote ?? "No player names to show."}</p>
            </div>
          )}
        </section>

        <aside className="flex flex-col gap-6">
          <section className="overflow-hidden rounded-xl border border-border bg-surface text-sm">
            <header className="border-b border-border px-5 py-3.5">
              <h2 className="font-semibold">Details</h2>
            </header>
            <dl className="divide-y divide-border">
              {server.details.map((d) => (
                <Row key={d.label} label={d.label} value={d.value} />
              ))}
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
            </dl>
          </section>

          <Suspense fallback={null}>
            <ManageLink game={server.game} id={server.id} />
          </Suspense>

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

      {server.addons && (
        <details className="group mt-6 overflow-hidden rounded-xl border border-border bg-surface">
          <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-3.5 text-sm font-semibold">
            <span>Resources</span>
            <span className="font-mono text-xs font-normal text-muted">
              {formatNumber(server.addons.items.length)} <span className="ml-1 inline-block transition group-open:rotate-180">▾</span>
            </span>
          </summary>
          <div className="flex flex-wrap gap-1.5 border-t border-border p-5">
            {server.addons.items.map((name, i) => (
              <span key={`${name}-${i}`} className="rounded border border-border bg-surface-2 px-2 py-0.5 font-mono text-xs text-muted">
                {name}
              </span>
            ))}
          </div>
        </details>
      )}

      <ShareEmbed game={server.game} id={server.id} name={server.name} />

      <Suspense fallback={<div className="mt-6 h-64 animate-pulse rounded-xl border border-border bg-surface" />}>
        <Reviews game={server.game} id={server.id} />
      </Suspense>

      <Suspense fallback={null}>
        <ReportSection game={server.game} id={server.id} />
      </Suspense>
    </article>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="bg-surface px-5 py-4">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 font-display text-3xl font-bold tabular-nums">{value}</p>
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
