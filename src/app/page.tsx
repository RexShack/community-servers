import Link from "next/link";
import { Suspense } from "react";
import { getRankings } from "@/lib/servers";
import { GAMES, GAME_IDS } from "@/lib/games";
import { formatNumber } from "@/lib/format";
import { MiniServerRow } from "@/components/server-row";
import { DataError, ListSkeleton } from "@/components/data-error";
import { UpdatedAgo } from "@/components/updated-ago";

export default function Home() {
  return (
    <>
      <section className="relative overflow-hidden border-b border-border">
        <div className="bg-grid pointer-events-none absolute inset-0" />
        <div className="relative mx-auto max-w-6xl px-4 pb-12 pt-16 sm:px-6 sm:pt-20">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-xs text-muted">
            <span className="live-dot h-1.5 w-1.5 rounded-full bg-live" />
            Live player counts from Cfx.re
          </span>
          <h1 className="mt-5 max-w-3xl text-4xl font-semibold tracking-tight sm:text-5xl">
            The most played RedM and FiveM community servers
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-muted">
            Compare roleplay communities by who&apos;s actually online. Search by name, tag or language, then jump
            straight into the game.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/redm"
              className="rounded-lg bg-foreground px-4 py-2.5 text-sm font-medium text-background transition hover:bg-white"
            >
              Browse RedM servers
            </Link>
            <Link
              href="/fivem"
              className="rounded-lg border border-border-strong bg-surface px-4 py-2.5 text-sm font-medium transition hover:bg-surface-2"
            >
              Browse FiveM servers
            </Link>
          </div>
          <Suspense fallback={<StatsFallback />}>
            <Stats />
          </Suspense>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <Suspense
          fallback={
            <div className="grid gap-6 lg:grid-cols-2">
              <ListSkeleton />
              <ListSkeleton />
            </div>
          }
        >
          <TopLists />
        </Suspense>
      </div>
    </>
  );
}

function StatCard({ label, value, hint }: { label: string; value: string; hint?: React.ReactNode }) {
  return (
    <div className="bg-surface px-5 py-4">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums tracking-tight">{value}</p>
      {hint && <p className="mt-1 text-xs text-subtle">{hint}</p>}
    </div>
  );
}

function StatsGrid({ children }: { children: React.ReactNode }) {
  return (
    <div className="mt-12 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border lg:grid-cols-4">
      {children}
    </div>
  );
}

function StatsFallback() {
  return (
    <StatsGrid>
      {["Players online", "Servers online", "RedM players", "FiveM players"].map((l) => (
        <StatCard key={l} label={l} value="—" />
      ))}
    </StatsGrid>
  );
}

async function Stats() {
  const data = await getRankings();
  if (data.error) return <StatsFallback />;
  const players = data.totals.redm.players + data.totals.fivem.players;
  const servers = data.totals.redm.servers + data.totals.fivem.servers;
  return (
    <StatsGrid>
      <StatCard label="Players online" value={formatNumber(players)} hint={<UpdatedAgo iso={data.fetchedAt} />} />
      <StatCard label="Servers online" value={formatNumber(servers)} hint="Across both games" />
      <StatCard
        label="RedM players"
        value={formatNumber(data.totals.redm.players)}
        hint={`${formatNumber(data.totals.redm.servers)} servers`}
      />
      <StatCard
        label="FiveM players"
        value={formatNumber(data.totals.fivem.players)}
        hint={`${formatNumber(data.totals.fivem.servers)} servers`}
      />
    </StatsGrid>
  );
}

async function TopLists() {
  const data = await getRankings();
  if (data.error) return <DataError message={data.error} />;
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {GAME_IDS.map((id) => {
        const game = GAMES[id];
        return (
          <section key={id} className="overflow-hidden rounded-xl border border-border bg-surface">
            <div className="flex items-center justify-between gap-4 border-b border-border px-4 py-4">
              <div className="flex items-center gap-3">
                <span className="h-8 w-1 rounded-full" style={{ background: game.accent }} />
                <div>
                  <h2 className="font-semibold tracking-tight">Top {game.name} servers</h2>
                  <p className="text-xs text-muted">{game.title}</p>
                </div>
              </div>
              <Link href={`/${id}`} className="text-sm text-muted hover:text-foreground">
                View all →
              </Link>
            </div>
            <ol>
              {data.servers[id].slice(0, 10).map((s) => (
                <MiniServerRow key={s.id} server={s} />
              ))}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
