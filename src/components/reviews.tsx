/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { connection } from "next/server";
import type { GameId } from "@/lib/games";
import { getReviews } from "@/lib/reviews/queries";
import { getMember } from "@/lib/supabase/server";
import { LocalTime } from "./local-time";
import { ReviewForm } from "./review-form";
import { Stars } from "./stars";

/** Average rating, the member's own review form and everyone's reviews. Reads cookies: keep it in Suspense. */
export async function Reviews({ game, id }: { game: GameId; id: string }) {
  await connection();
  const user = await getMember();
  const data = await getReviews(game, id, user?.id ?? null);
  if (!data) return null;
  return (
    <section id="reviews" className="mt-6 scroll-mt-20 overflow-hidden rounded-xl border border-border bg-surface">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-3.5">
        <h2 className="text-sm font-semibold">Reviews</h2>
        {data.average !== null && (
          <span className="flex items-center gap-2 text-xs text-muted">
            <Stars rating={data.average} />
            {data.average.toFixed(1)} from {data.count} {data.count === 1 ? "review" : "reviews"}
          </span>
        )}
      </header>

      {!user ? (
        <p className="border-b border-border p-5 text-sm text-muted">
          <Link href={`/login?next=/${game}/${id}`} prefetch={false} className="text-foreground underline underline-offset-4 hover:text-accent">
            Sign in with Discord
          </Link>{" "}
          to leave a review.
        </p>
      ) : data.own?.hidden ? (
        <p className="border-b border-border p-5 text-sm text-muted">A moderator has hidden your review of this server.</p>
      ) : (
        <ReviewForm key={`${game}/${id}`} game={game} id={id} own={data.own} />
      )}

      {data.reviews.length === 0 ? (
        <p className="p-5 text-sm text-muted">No reviews yet.</p>
      ) : (
        <ul className="divide-y divide-border">
          {data.reviews.map((r) => (
            <li key={r.id} className="p-5">
              <div className="flex items-center gap-3">
                {r.avatar ? (
                  <img src={r.avatar} alt="" width={32} height={32} className="h-8 w-8 rounded-full" referrerPolicy="no-referrer" loading="lazy" />
                ) : (
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-3 text-xs">{r.name[0]?.toUpperCase()}</span>
                )}
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">
                    {r.name}
                    {r.mine && <span className="ml-2 text-xs font-normal text-accent">You</span>}
                  </p>
                  <p className="flex flex-wrap items-center gap-2 text-xs text-subtle">
                    <Stars rating={r.rating} className="text-xs" />
                    <LocalTime iso={r.createdAt.toISOString()} />
                    {r.edited && <span>(edited)</span>}
                  </p>
                </div>
              </div>
              <p className="mt-3 whitespace-pre-line break-words text-sm text-muted">{r.body}</p>
            </li>
          ))}
        </ul>
      )}
      {data.count > data.reviews.length && (
        <p className="border-t border-border px-5 py-3 text-xs text-subtle">Showing the newest {data.reviews.length} of {data.count}.</p>
      )}
    </section>
  );
}
