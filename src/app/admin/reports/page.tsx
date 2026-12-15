import Link from "next/link";
import { AdminShell, Panel, Rows, buttonClass, when } from "@/components/admin/ui";
import { handleReport } from "@/lib/admin/actions";
import { requireAdmin } from "@/lib/admin/auth";
import { sql } from "@/lib/db";

export default async function AdminReports({ searchParams }: PageProps<"/admin/reports">) {
  await requireAdmin();
  const { msg } = await searchParams;
  const reports = await sql()!<
    { id: string; game: string; ext_id: string; server_name: string; reason: string; status: string; created_at: Date; discord_id: string | null; member: string | null; open_for_server: number }[]
  >`
    select r.id, r.game, r.ext_id, r.server_name, r.reason, r.status, r.created_at, i.provider_id as discord_id,
      coalesce(i.identity_data->'custom_claims'->>'global_name', i.identity_data->>'full_name', i.identity_data->>'name') as member,
      (select count(*)::int from reports.report o where o.game = r.game and o.ext_id = r.ext_id and o.status = 'open') as open_for_server
    from reports.report r
    left join auth.identities i on i.user_id = r.user_id and i.provider = 'discord'
    order by (r.status = 'open') desc, r.created_at desc limit 100`;
  const open = reports.filter((r) => r.status === "open").length;
  return (
    <AdminShell current="/admin/reports" msg={msg}>
      <Panel title={`Server reports (${open} open, latest 100)`}>
        <Rows
          head={["When (UTC)", "Member", "Server", "Reason", ""]}
          empty="No reports yet."
          rows={reports.map((r) => [
            when(r.created_at),
            <span key="m">
              {r.member ?? "Unknown"}
              <span className="block font-mono text-xs text-subtle">{r.discord_id}</span>
            </span>,
            <span key="s" className="block min-w-40">
              <Link href={`/${r.game}/${r.ext_id}`} prefetch={false} className="underline underline-offset-2 hover:text-accent">
                {r.server_name || r.ext_id}
              </Link>
              <span className="block text-xs text-subtle">
                {r.game}
                {r.status === "open" && r.open_for_server > 1 ? ` · ${r.open_for_server} open reports` : ""}
              </span>
            </span>,
            <span key="r" className="block min-w-64 max-w-md whitespace-pre-line break-words text-muted">
              {r.reason}
            </span>,
            r.status === "open" ? (
              <div key="a" className="flex justify-end gap-2">
                <form action={handleReport}>
                  <input type="hidden" name="id" value={r.id} />
                  <input type="hidden" name="status" value="resolved" />
                  <button className={buttonClass}>Resolve</button>
                </form>
                <form action={handleReport}>
                  <input type="hidden" name="id" value={r.id} />
                  <input type="hidden" name="status" value="dismissed" />
                  <button className={buttonClass}>Dismiss</button>
                </form>
              </div>
            ) : (
              <span key="a" className="block text-right text-xs capitalize text-subtle">{r.status}</span>
            ),
          ])}
        />
        <p className="mt-4 text-xs text-subtle">
          To act on a server, hide it from the <Link href="/admin/servers" prefetch={false} className="underline underline-offset-2">Servers</Link> tab, then resolve the report.
        </p>
      </Panel>
    </AdminShell>
  );
}
