import { ConfirmButton } from "@/components/admin/confirm-button";
import { AdminShell, Panel, Rows, buttonClass, inputClass, when } from "@/components/admin/ui";
import { banMember, removeBoost, removeMemberBoosts, unbanMember } from "@/lib/admin/actions";
import { requireAdmin } from "@/lib/admin/auth";
import { sql } from "@/lib/db";

export default async function AdminBoosts({ searchParams }: PageProps<"/admin/boosts">) {
  await requireAdmin();
  const { msg } = await searchParams;
  const db = sql()!;
  const [boosts, bans] = await Promise.all([
    db<{ id: string; game: string; ext_id: string; server: string | null; created_at: Date; discord_id: string | null; member: string | null }[]>`
      select b.id, b.game, b.ext_id, s.name as server, b.created_at, i.provider_id as discord_id,
        coalesce(i.identity_data->'custom_claims'->>'global_name', i.identity_data->>'full_name', i.identity_data->>'name') as member
      from boosts.boost b
      left join auth.identities i on i.user_id = b.user_id and i.provider = 'discord'
      left join stats.server s on s.game = b.game and s.ext_id = b.ext_id
      order by b.created_at desc limit 100`,
    db<{ discord_id: string; reason: string; created_at: Date }[]>`
      select discord_id, reason, created_at from site_admin.ban order by created_at desc`,
  ]);
  return (
    <AdminShell current="/admin/boosts" msg={msg}>
      <Panel title="Recent boosts (latest 100)">
        <Rows
          head={["When (UTC)", "Member", "Server", ""]}
          empty="No boosts yet."
          rows={boosts.map((b) => [
            when(b.created_at),
            <span key="m">
              {b.member ?? "Unknown"}
              <span className="block font-mono text-xs text-subtle">{b.discord_id}</span>
            </span>,
            `${b.game}: ${b.server ?? b.ext_id}`,
            <div key="a" className="flex justify-end gap-2">
              <form action={removeBoost}>
                <input type="hidden" name="id" value={b.id} />
                <input type="hidden" name="label" value={`${b.game}/${b.ext_id} by ${b.discord_id}`} />
                <button className={buttonClass}>Remove</button>
              </form>
              {b.discord_id && (
                <form action={removeMemberBoosts}>
                  <input type="hidden" name="discordId" value={b.discord_id} />
                  <ConfirmButton className={buttonClass} ask={`Permanently remove every boost from ${b.member ?? b.discord_id}?`}>
                    Remove all
                  </ConfirmButton>
                </form>
              )}
            </div>,
          ])}
        />
      </Panel>
      <Panel title="Ban a member from boosting and reviewing">
        <form action={banMember} className="flex flex-wrap gap-2">
          <input name="discordId" required pattern="\d{15,22}" placeholder="Discord user ID" className={inputClass} />
          <input name="reason" maxLength={200} placeholder="Reason (optional)" className={`${inputClass} flex-1`} />
          <button className={buttonClass}>Ban</button>
        </form>
        <div className="mt-5">
          <Rows
            head={["Discord ID", "Reason", "Since (UTC)", ""]}
            empty="Nobody is banned."
            rows={bans.map((b) => [
              <span key="i" className="font-mono text-xs">{b.discord_id}</span>,
              b.reason || "-",
              when(b.created_at),
              <form key="u" action={unbanMember} className="text-right">
                <input type="hidden" name="discordId" value={b.discord_id} />
                <button className={buttonClass}>Unban</button>
              </form>,
            ])}
          />
        </div>
      </Panel>
    </AdminShell>
  );
}
