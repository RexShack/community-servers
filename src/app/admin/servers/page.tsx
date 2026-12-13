import { AdminShell, Panel, Rows, buttonClass, inputClass } from "@/components/admin/ui";
import { setServerFlag } from "@/lib/admin/actions";
import { requireAdmin } from "@/lib/admin/auth";
import { sql } from "@/lib/db";
import { GAMES, GAME_IDS, isGameId, type GameId } from "@/lib/games";
import { getUnmoderatedRanking } from "@/lib/servers";

type Flag = { game: string; ext_id: string; name: string; hidden: boolean; featured: boolean };

function Toggle({ game, extId, name, flag, on, label }: { game: string; extId: string; name: string; flag: "hidden" | "featured"; on: boolean; label: string }) {
  return (
    <form action={setServerFlag}>
      <input type="hidden" name="game" value={game} />
      <input type="hidden" name="extId" value={extId} />
      <input type="hidden" name="name" value={name} />
      <input type="hidden" name="flag" value={flag} />
      <input type="hidden" name="on" value={on ? "1" : "0"} />
      <button className={buttonClass}>{label}</button>
    </form>
  );
}

function Controls({ game, extId, name, hidden, featured }: { game: string; extId: string; name: string; hidden: boolean; featured: boolean }) {
  return (
    <div className="flex justify-end gap-2">
      <Toggle game={game} extId={extId} name={name} flag="featured" on={!featured} label={featured ? "Unfeature" : "Feature"} />
      <Toggle game={game} extId={extId} name={name} flag="hidden" on={!hidden} label={hidden ? "Unhide" : "Hide"} />
    </div>
  );
}

export default async function AdminServers({ searchParams }: PageProps<"/admin/servers">) {
  await requireAdmin();
  const params = await searchParams;
  const game: GameId = typeof params.game === "string" && isGameId(params.game) ? params.game : "redm";
  const q = typeof params.q === "string" ? params.q.trim().toLowerCase() : "";
  const [flags, ranking] = await Promise.all([
    sql()!<Flag[]>`select game, ext_id, name, hidden, featured from site_admin.server_flag order by updated_at desc`,
    getUnmoderatedRanking(game),
  ]);
  const flagOf = new Map(flags.filter((f) => f.game === game).map((f) => [f.ext_id, f]));
  const found = ranking.servers.filter((s) => !q || s.name.toLowerCase().includes(q) || s.id.toLowerCase() === q).slice(0, 40);
  return (
    <AdminShell current="/admin/servers" msg={params.msg}>
      <Panel title="Hidden and featured">
        <Rows
          head={["Game", "Server", "Status", ""]}
          empty="No servers are hidden or featured."
          rows={flags.map((f) => [
            f.game,
            f.name || f.ext_id,
            f.hidden ? "Hidden" : "Featured",
            <Controls key="c" game={f.game} extId={f.ext_id} name={f.name} hidden={f.hidden} featured={f.featured} />,
          ])}
        />
      </Panel>
      <Panel title="Find a server">
        <form className="mb-4 flex flex-wrap gap-2">
          <select name="game" defaultValue={game} className={inputClass} aria-label="Game">
            {GAME_IDS.map((id) => <option key={id} value={id}>{GAMES[id].name}</option>)}
          </select>
          <input name="q" defaultValue={q} placeholder="Name or server ID" className={`${inputClass} flex-1`} />
          <button className={buttonClass}>Search</button>
        </form>
        {ranking.error && <p className="mb-3 text-[#f87171]">{ranking.error}</p>}
        <Rows
          head={["Rank", "Server", "Players", ""]}
          empty="No ranked server matches."
          rows={found.map((s) => {
            const f = flagOf.get(s.id);
            return [
              s.rank,
              s.name,
              s.players,
              <Controls key="c" game={game} extId={s.id} name={s.name} hidden={Boolean(f?.hidden)} featured={Boolean(f?.featured)} />,
            ];
          })}
        />
      </Panel>
    </AdminShell>
  );
}
