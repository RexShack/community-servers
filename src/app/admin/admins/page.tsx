import { ConfirmButton } from "@/components/admin/confirm-button";
import { AdminShell, Panel, Rows, buttonClass, inputClass, when } from "@/components/admin/ui";
import { addAdmin, removeAdmin } from "@/lib/admin/actions";
import { requireAdmin } from "@/lib/admin/auth";
import { sql } from "@/lib/db";

export default async function AdminAdmins({ searchParams }: PageProps<"/admin/admins">) {
  const me = await requireAdmin();
  const { msg } = await searchParams;
  const db = sql()!;
  const owner = me.role === "owner";
  const [admins, log] = await Promise.all([
    db<{ discord_id: string; role: string; note: string }[]>`
      select discord_id, role, note from site_admin.admin order by role desc, created_at`,
    db<{ actor_name: string; action: string; detail: string; created_at: Date }[]>`
      select actor_name, action, detail, created_at from site_admin.audit order by id desc limit 100`,
  ]);
  return (
    <AdminShell current="/admin/admins" msg={msg}>
      <Panel title="Admins">
        <Rows
          head={["Discord ID", "Role", "Note", ""]}
          empty="No admins."
          rows={admins.map((a) => [
            <span key="i" className="font-mono text-xs">{a.discord_id}</span>,
            a.role,
            a.note || "-",
            owner && a.role !== "owner" ? (
              <form key="r" action={removeAdmin} className="text-right">
                <input type="hidden" name="discordId" value={a.discord_id} />
                <ConfirmButton className={buttonClass} ask={`Remove admin access for ${a.note || a.discord_id}?`}>Remove</ConfirmButton>
              </form>
            ) : null,
          ])}
        />
        {owner && (
          <form action={addAdmin} className="mt-4 flex flex-wrap gap-2">
            <input name="discordId" required pattern="\d{15,22}" placeholder="Discord user ID" className={inputClass} />
            <input name="note" maxLength={80} placeholder="Name or note" className={`${inputClass} flex-1`} />
            <button className={buttonClass}>Add admin</button>
          </form>
        )}
      </Panel>
      <Panel title="Activity log (latest 100)">
        <Rows
          head={["When (UTC)", "Who", "Action", "Details"]}
          empty="Nothing yet."
          rows={log.map((l) => [when(l.created_at), l.actor_name, l.action, l.detail])}
        />
      </Panel>
    </AdminShell>
  );
}
