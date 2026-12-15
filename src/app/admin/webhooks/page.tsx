import Link from "next/link";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { AdminShell, Panel, Rows, buttonClass, inputClass, when } from "@/components/admin/ui";
import { addWebhook, removeWebhook, testWebhook, toggleWebhook, updateWebhook } from "@/lib/admin/actions";
import { requireAdmin } from "@/lib/admin/auth";
import { sql } from "@/lib/db";
import { GAMES, GAME_IDS, isGameId } from "@/lib/games";

export default async function AdminWebhooks({ searchParams }: PageProps<"/admin/webhooks">) {
  await requireAdmin();
  const { msg, edit } = await searchParams;
  // The URL is deliberately not selected: once saved, it is never sent back to the browser.
  const hooks = await sql()!<{ id: string; label: string; kind: string; game: string | null; show_member: boolean; enabled: boolean; last_sent_at: Date | null; last_error: string | null }[]>`
    select id, label, kind, game, show_member, enabled, last_sent_at, last_error from site_admin.webhook order by created_at`;
  const editing = typeof edit === "string" ? hooks.find((h) => h.id === edit) : undefined;
  const id = (value: string) => <input type="hidden" name="id" value={value} />;
  return (
    <AdminShell current="/admin/webhooks" msg={msg}>
      <Panel title="Discord alert webhooks">
        <Rows
          head={["Name", "Alerts", "Games", "Member name", "Last sent (UTC)", ""]}
          empty="No webhooks yet."
          rows={hooks.map((h) => [
            <span key="n">
              {h.label}
              {!h.enabled && <span className="ml-2 text-xs text-subtle">(off)</span>}
              {h.last_error && <span className="block text-xs text-[#f87171]">{h.last_error}</span>}
            </span>,
            h.kind === "report" ? "Reports" : "Boosts",
            h.game && isGameId(h.game) ? GAMES[h.game].name : "All games",
            h.show_member ? "Shown" : "Hidden",
            h.last_sent_at ? when(h.last_sent_at) : "Never",
            <div key="a" className="flex justify-end gap-2">
              <Link href={`/admin/webhooks?edit=${h.id}`} prefetch={false} className={buttonClass}>Edit</Link>
              <form action={testWebhook}>{id(h.id)}<button className={buttonClass}>Test</button></form>
              <form action={toggleWebhook}>{id(h.id)}<button className={buttonClass}>{h.enabled ? "Turn off" : "Turn on"}</button></form>
              <form action={removeWebhook}>
                {id(h.id)}
                <ConfirmButton className={buttonClass} ask={`Delete the webhook "${h.label}"?`}>Delete</ConfirmButton>
              </form>
            </div>,
          ])}
        />
      </Panel>
      {editing && (
        <Panel title={`Edit "${editing.label}"`}>
          <form action={updateWebhook} key={editing.id} className="flex max-w-xl flex-col gap-3">
            {id(editing.id)}
            <input name="label" required maxLength={60} defaultValue={editing.label} aria-label="Name" className={inputClass} />
            <input name="url" type="password" maxLength={300} autoComplete="off" placeholder="Leave blank to keep the current webhook URL" aria-label="New webhook URL" className={inputClass} />
            <select name="kind" defaultValue={editing.kind} aria-label="Alert type" className={inputClass}>
              <option value="boost">Boost alerts</option>
              <option value="report">Member reports of servers</option>
            </select>
            <select name="game" defaultValue={editing.game ?? ""} aria-label="Games" className={inputClass}>
              <option value="">All games</option>
              {GAME_IDS.map((g) => <option key={g} value={g}>{GAMES[g].name} only</option>)}
            </select>
            <label className="flex items-center gap-2">
              <input type="checkbox" name="showMember" defaultChecked={editing.show_member} /> Show the member&apos;s name in the alert
            </label>
            <div className="flex gap-2">
              <button className={buttonClass}>Save changes</button>
              <Link href="/admin/webhooks" prefetch={false} className={buttonClass}>Cancel</Link>
            </div>
          </form>
        </Panel>
      )}
      <Panel title="Add a webhook">
        <p className="mb-4 max-w-xl text-muted">
          In Discord, open the channel&apos;s settings, then Integrations, Webhooks, New Webhook, and copy its URL. Add one
          webhook per channel, and choose whether it gets boost alerts or member reports, and for which game.
        </p>
        <form action={addWebhook} className="flex max-w-xl flex-col gap-3">
          <input name="label" required maxLength={60} placeholder="Name, e.g. #redm-boosts" aria-label="Name" className={inputClass} />
          <input name="url" type="password" required maxLength={300} autoComplete="off" placeholder="https://discord.com/api/webhooks/…" aria-label="Webhook URL" className={inputClass} />
          <select name="kind" aria-label="Alert type" className={inputClass}>
            <option value="boost">Boost alerts</option>
            <option value="report">Member reports of servers</option>
          </select>
          <select name="game" aria-label="Games" className={inputClass}>
            <option value="">All games</option>
            {GAME_IDS.map((g) => <option key={g} value={g}>{GAMES[g].name} only</option>)}
          </select>
          <label className="flex items-center gap-2">
            <input type="checkbox" name="showMember" /> Show the member&apos;s name in the alert
          </label>
          <button className={`${buttonClass} self-start`}>Add webhook</button>
        </form>
      </Panel>
    </AdminShell>
  );
}
