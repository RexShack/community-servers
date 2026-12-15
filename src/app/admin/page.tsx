import { AdminShell, Panel, Rows } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { BOOST_WINDOW_DAYS } from "@/lib/boosts/config";
import { sql } from "@/lib/db";

export default async function AdminOverview() {
  await requireAdmin();
  const db = sql()!;
  const [[n], top] = await Promise.all([
    db<Record<string, number>[]>`
      select
        (select count(*)::int from auth.users) as members,
        (select count(*)::int from boosts.boost where day = (now() at time zone 'utc')::date) as today,
        (select count(*)::int from boosts.boost where created_at > now() - interval '30 days') as month,
        (select count(*)::int from site_admin.ban) as bans,
        (select count(*)::int from site_admin.server_flag where hidden) as hidden,
        (select count(*)::int from site_admin.server_flag where featured) as featured`,
    db<{ game: string; ext_id: string; name: string | null; boosts: number }[]>`
      select b.game, b.ext_id, s.name, sum(b.amount)::int as boosts from boosts.boost b
      left join stats.server s on s.game = b.game and s.ext_id = b.ext_id
      where b.created_at > now() - make_interval(days => ${BOOST_WINDOW_DAYS})
      group by 1, 2, 3 order by 4 desc limit 10`,
  ]);
  const stats = [
    ["Members", n.members],
    ["Boosts today", n.today],
    ["Boosts, 30 days", n.month],
    ["Banned", n.bans],
    ["Hidden servers", n.hidden],
    ["Featured servers", n.featured],
  ] as const;
  return (
    <AdminShell current="/admin">
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border md:grid-cols-6">
        {stats.map(([label, value]) => (
          <div key={label} className="bg-surface px-4 py-3">
            <dt className="text-xs text-muted">{label}</dt>
            <dd className="font-display text-2xl font-bold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <Panel title={`Most boosted, last ${BOOST_WINDOW_DAYS} days`}>
        <Rows
          head={["Game", "Server", "Boosts"]}
          rows={top.map((t) => [t.game, t.name ?? t.ext_id, t.boosts])}
          empty="No boosts yet."
        />
      </Panel>
    </AdminShell>
  );
}
