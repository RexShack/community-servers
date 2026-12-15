import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ApiKeyPanel } from "@/components/api-key-panel";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { buttonClass, inputClass, Panel, when } from "@/components/admin/ui";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { CopySnippet } from "@/components/copy-snippet";
import { releaseClaim, saveProfile, saveWebhook, startClaim, testWebhook, verifyClaim } from "@/lib/claims/actions";
import { DESCRIPTION_MAX, SERVER_ID, VERIFY_VAR } from "@/lib/claims/config";
import { sql, withTimeout } from "@/lib/db";
import { GAMES, isGameId, type GameId } from "@/lib/games";
import { getServer } from "@/lib/servers";
import { FRAMEWORKS, STYLES } from "@/lib/server-meta";
import { getMember } from "@/lib/supabase/server";
import { discordId } from "@/lib/boosts/membership";
import { absoluteUrl } from "@/lib/site";

export const metadata: Metadata = { title: "Manage your server", robots: { index: false, follow: false } };

const MESSAGES: Record<string, [string, boolean]> = {
  started: ["Your code is ready. Add it to your server config, restart it, then press Verify.", false],
  verified: ["Verified. This is now your page: add your details below.", false],
  notfound: [`We couldn't find your code in the server's public settings yet. Check the ${VERIFY_VAR} line, restart the server and give the list a minute to update.`, true],
  nopending: ["Start the claim first to get your code.", true],
  offline: ["That server isn't online right now. It has to be running to be claimed.", true],
  signin: ["Sign in with Discord first.", true],
  banned: ["Your account can't claim servers.", true],
  toomany: ["You have too many unfinished claims. Finish or wait for some of them first.", true],
  saved: ["Saved. Changes can take a minute to show for everyone.", false],
  hooksaved: ["Webhook saved. Use Send test to see it working.", false],
  hookcleared: ["Webhook removed.", false],
  hooktested: ["Test vote delivered.", false],
  hookfailed: ["The test didn't go through. The reason is shown under the webhook.", true],
  nohook: ["Save a webhook URL first.", true],
  released: ["You gave up this page. It shows the server's own details again.", false],
  badhook: ["That webhook URL isn't allowed. It must be a public https:// address.", true],
  baddiscord: ["That isn't a Discord invite link.", true],
  badlink: ["Links must be https:// addresses, no longer than the limit.", true],
  bigtext: [`The description can be at most ${DESCRIPTION_MAX} characters.`, true],
  bad: ["That input wasn't valid.", true],
  error: ["Something went wrong. Try again.", true],
};

type Claim = {
  user_id: string;
  server_name: string;
  verified_at: Date;
  description: string;
  discord: string;
  website: string;
  banner: string;
  framework: string;
  style: string;
  whitelist: boolean | null;
  voice: boolean | null;
  has_hook: boolean;
  has_key: boolean;
  vote_last_sent_at: Date | null;
  vote_last_error: string | null;
  secret: string;
};

export default function ManagePage({ params, searchParams }: PageProps<"/manage/[game]/[id]">) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <Suspense fallback={<div className="h-72 animate-pulse rounded-xl border border-border bg-surface" />}>
        <Manage params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

const tri = (v: boolean | null) => (v === true ? "yes" : v === false ? "no" : "");

async function Manage({ params, searchParams }: Pick<PageProps<"/manage/[game]/[id]">, "params" | "searchParams">) {
  await connection();
  const { game: gameParam, id } = await params;
  if (!isGameId(gameParam) || !SERVER_ID.test(id)) notFound();
  const game: GameId = gameParam;
  const { msg } = await searchParams;
  const note = typeof msg === "string" && Object.hasOwn(MESSAGES, msg) ? MESSAGES[msg] : null;

  const [user, server] = await Promise.all([getMember(), getServer(game, id)]);
  const here = `/manage/${game}/${id}`;
  const name = server?.name ?? id;
  const header = (
    <>
      <Breadcrumbs items={[{ name: "Overview", href: "/" }, { name: GAMES[game].name, href: `/${game}` }, { name, href: `/${game}/${id}` }, { name: "Manage" }]} />
      <h1 className="mt-4 text-3xl font-bold">Manage {name}</h1>
      {note && (
        <p role="status" className={`mt-4 text-sm ${note[1] ? "text-[#f87171]" : "text-live"}`}>
          {note[0]}
        </p>
      )}
    </>
  );

  const discord = user ? discordId(user) : null;
  if (!user || !discord) {
    return (
      <>
        {header}
        <Panel title="Sign in to claim this server">
          <p className="mb-4 max-w-xl text-muted">
            Owners can add a description, banner, Discord invite and tags to their page, show a verified badge, and get a
            webhook when members vote. Sign in with Discord, then prove you run the server.
          </p>
          <Link href={`/login?next=${encodeURIComponent(here)}`} prefetch={false} className={buttonClass}>
            Sign in with Discord
          </Link>
        </Panel>
      </>
    );
  }

  const db = sql();
  let claim: Claim | null = null;
  let token: string | null = null;
  let unavailable = !db;
  if (db) {
    try {
      [claim = null] = await withTimeout(
        db<Claim[]>`
          select user_id, server_name, verified_at, description, discord, website, banner, framework, style, whitelist, voice,
                 vote_webhook_url <> '' as has_hook, api_key_hash is not null as has_key, vote_last_sent_at, vote_last_error, vote_secret as secret
          from claims.server where game = ${game} and ext_id = ${id}`,
      );
      if (claim?.user_id !== user.id) {
        const [row] = await withTimeout(
          db<{ token: string }[]>`select token from claims.pending where user_id = ${user.id}::uuid and game = ${game} and ext_id = ${id}`,
        );
        token = row?.token ?? null;
      }
    } catch (e) {
      console.error("manage page failed", e);
      unavailable = true;
    }
  }
  if (unavailable) {
    return (
      <>
        {header}
        <Panel title="Not available yet">
          <p className="text-muted">Claiming servers isn&apos;t switched on right now. Try again later.</p>
        </Panel>
      </>
    );
  }

  const hidden = (
    <>
      <input type="hidden" name="game" value={game} />
      <input type="hidden" name="id" value={id} />
    </>
  );

  // Not the owner: show how to claim.
  if (!claim || claim.user_id !== user.id) {
    return (
      <>
        {header}
        <Panel title={claim ? "This server already has an owner" : "Claim this server"}>
          <p className="mb-4 max-w-xl text-muted">
            {claim
              ? "Another member has claimed this page. If you run the server, you can still prove it with the steps below, and the page will move to you."
              : "Prove you run this server and you can add a description, banner, Discord invite and tags, get a verified badge, and receive vote webhooks."}
          </p>
          {token ? (
            <ol className="flex max-w-xl list-decimal flex-col gap-4 pl-5 text-sm">
              <li>
                Add this line to your <code className="font-mono text-xs">server.cfg</code>:
                <div className="mt-2">
                  <CopySnippet text={`sets ${VERIFY_VAR} "${token}"`} rows={1} />
                </div>
              </li>
              <li>Restart the server (or run the line in its console). It is shown in the public server list, so it can be read from there.</li>
              <li>
                Wait about a minute, then verify:
                <form action={verifyClaim} className="mt-2">
                  {hidden}
                  <button className={buttonClass}>Verify</button>
                </form>
              </li>
            </ol>
          ) : (
            <form action={startClaim}>
              {hidden}
              <button className={buttonClass} disabled={!server}>Start claiming</button>
              {!server && <span className="ml-3 text-xs text-subtle">The server has to be online.</span>}
            </form>
          )}
        </Panel>
      </>
    );
  }

  // The owner.
  const frameworks = FRAMEWORKS.filter((f) => f.games.includes(game));
  return (
    <>
      {header}
      <p className="mt-2 text-sm text-muted">
        <span className="rounded bg-live/15 px-1.5 py-0.5 text-xs font-medium text-live">Verified owner</span>{" "}
        since {when(claim.verified_at).slice(0, 10)} ·{" "}
        <Link href={`/${game}/${id}`} className="underline underline-offset-2 hover:text-foreground">View your page</Link>
      </p>
      <div className="mt-6 flex flex-col gap-6">
        <Panel title="Page details">
          <form action={saveProfile} className="flex flex-col gap-4">
            {hidden}
            <Field label="Description" hint={`Shown instead of the one in the server list. Up to ${DESCRIPTION_MAX} characters.`}>
              <textarea name="description" rows={4} maxLength={DESCRIPTION_MAX} defaultValue={claim.description} className={`${inputClass} h-auto w-full resize-y py-2`} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Discord invite" hint="discord.gg/…">
                <input name="discord" defaultValue={claim.discord} maxLength={80} className={`${inputClass} w-full`} />
              </Field>
              <Field label="Website" hint="https://…">
                <input name="website" defaultValue={claim.website} maxLength={200} className={`${inputClass} w-full`} />
              </Field>
            </div>
            <Field label="Banner image" hint="A direct https:// link to an image, wide (4:1 works best).">
              <input name="banner" defaultValue={claim.banner} maxLength={300} className={`${inputClass} w-full`} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Framework">
                <select name="framework" defaultValue={claim.framework} className={`${inputClass} w-full`}>
                  <option value="">Detect automatically</option>
                  {frameworks.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
                </select>
              </Field>
              <Field label="Play style">
                <select name="style" defaultValue={claim.style} className={`${inputClass} w-full`}>
                  <option value="">Detect automatically</option>
                  {STYLES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                </select>
              </Field>
              <Field label="Whitelist">
                <select name="whitelist" defaultValue={tri(claim.whitelist)} className={`${inputClass} w-full`}>
                  <option value="">Detect automatically</option>
                  <option value="yes">Whitelisted (application needed)</option>
                  <option value="no">Open to everyone</option>
                </select>
              </Field>
              <Field label="Voice chat">
                <select name="voice" defaultValue={tri(claim.voice)} className={`${inputClass} w-full`}>
                  <option value="">Not said</option>
                  <option value="yes">Required</option>
                  <option value="no">Not required</option>
                </select>
              </Field>
            </div>
            <button className={`${buttonClass} self-start`}>Save details</button>
          </form>
        </Panel>

        <Panel title="Vote webhook">
          <p className="mb-4 max-w-xl text-muted">
            Every time a member boosts your server we send the voter&apos;s Discord name and ID to this address, so you can
            reward them in game. Paste a Discord channel webhook to get a message in your own Discord, or any https URL
            for your own code (see the{" "}
            <Link href="/guide#owners" className="underline underline-offset-2 hover:text-foreground">guide</Link>).
          </p>
          {claim.has_hook && (
            <p className="mb-3 text-xs text-muted">
              A webhook is set.{" "}
              {claim.vote_last_error ? (
                <span className="text-[#f87171]">Last delivery failed: {claim.vote_last_error}</span>
              ) : claim.vote_last_sent_at ? (
                <>Last delivered {when(claim.vote_last_sent_at)} UTC.</>
              ) : (
                <>Nothing sent yet.</>
              )}
            </p>
          )}
          <form action={saveWebhook} className="flex max-w-xl flex-col gap-3">
            {hidden}
            <input
              name="url"
              type="password"
              maxLength={300}
              autoComplete="off"
              aria-label="Webhook URL"
              placeholder={claim.has_hook ? "Paste a new URL to replace the saved one" : "https://discord.com/api/webhooks/…"}
              className={inputClass}
            />
            <CopySnippet label="Signing secret (only needed for your own code)" text={claim.secret} rows={1} />
            <div className="flex flex-wrap gap-2">
              <button className={buttonClass}>Save webhook</button>
              {claim.has_hook && (
                <>
                  <button formAction={testWebhook} className={buttonClass}>Send test</button>
                  <button name="clear" value="1" className={buttonClass}>Remove</button>
                </>
              )}
            </div>
          </form>
        </Panel>

        <Panel title="Vote API key">
          <p className="mb-4 max-w-xl text-muted">
            Ask GGShard whether a player has voted, for example when they join your server:{" "}
            <code className="font-mono text-xs">GET {absoluteUrl("/api/v1/votes/<discord id>")}</code> with the key as a
            Bearer token.
          </p>
          <ApiKeyPanel game={game} id={id} hasKey={claim.has_key} />
        </Panel>

        <Panel title="Give up this page">
          <form action={releaseClaim} className="flex flex-wrap items-center gap-4">
            {hidden}
            <ConfirmButton className={buttonClass} ask="Give up this page? Your details, webhook and API key are deleted.">
              Release this server
            </ConfirmButton>
            <span className="text-xs text-subtle">Removes your details, webhook and API key.</span>
          </form>
        </Panel>
      </div>
    </>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm">
      <span className="font-medium">{label}</span>
      {children}
      {hint && <span className="text-xs text-subtle">{hint}</span>}
    </label>
  );
}
