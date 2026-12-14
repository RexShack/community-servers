import { ConfirmButton } from "@/components/admin/confirm-button";
import { AdminShell, Panel, Rows, buttonClass, when } from "@/components/admin/ui";
import { removeReview, setReviewHidden } from "@/lib/admin/actions";
import { requireAdmin } from "@/lib/admin/auth";
import { sql } from "@/lib/db";

export default async function AdminReviews({ searchParams }: PageProps<"/admin/reviews">) {
  await requireAdmin();
  const { msg } = await searchParams;
  const reviews = await sql()!<
    { id: string; game: string; ext_id: string; server: string | null; rating: number; body: string; hidden: boolean; updated_at: Date; discord_id: string | null; member: string | null }[]
  >`
    select r.id, r.game, r.ext_id, s.name as server, r.rating, r.body, r.hidden, r.updated_at, i.provider_id as discord_id,
      coalesce(i.identity_data->'custom_claims'->>'global_name', i.identity_data->>'full_name', i.identity_data->>'name') as member
    from reviews.review r
    left join auth.identities i on i.user_id = r.user_id and i.provider = 'discord'
    left join stats.server s on s.game = r.game and s.ext_id = r.ext_id
    order by r.updated_at desc limit 100`;
  return (
    <AdminShell current="/admin/reviews" msg={msg}>
      <Panel title="Reviews (latest 100 posted or edited)">
        <Rows
          head={["When (UTC)", "Member", "Server", "Review", ""]}
          empty="No reviews yet."
          rows={reviews.map((r) => [
            when(r.updated_at),
            <span key="m">
              {r.member ?? "Unknown"}
              <span className="block font-mono text-xs text-subtle">{r.discord_id}</span>
            </span>,
            `${r.game}: ${r.server ?? r.ext_id}`,
            <span key="r" className="block min-w-64 max-w-md break-words">
              {r.rating}/5{r.hidden && <span className="ml-2 text-xs text-[#f87171]">Hidden</span>}
              <span className="block whitespace-pre-line text-muted">{r.body}</span>
            </span>,
            <div key="a" className="flex justify-end gap-2">
              <form action={setReviewHidden}>
                <input type="hidden" name="id" value={r.id} />
                <input type="hidden" name="on" value={r.hidden ? "0" : "1"} />
                <button className={buttonClass}>{r.hidden ? "Unhide" : "Hide"}</button>
              </form>
              <form action={removeReview}>
                <input type="hidden" name="id" value={r.id} />
                <ConfirmButton className={buttonClass} ask="Permanently delete this review? The member will be able to post a new one.">
                  Delete
                </ConfirmButton>
              </form>
            </div>,
          ])}
        />
      </Panel>
    </AdminShell>
  );
}
