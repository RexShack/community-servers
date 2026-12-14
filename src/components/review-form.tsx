"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteReview, saveReview } from "@/lib/reviews/actions";
import { REVIEW_MAX_LENGTH, REVIEW_MIN_LENGTH } from "@/lib/reviews/config";
import { DISCORD_URL } from "@/lib/site";

type Props = { game: string; id: string; own: { rating: number; body: string } | null };

export function ReviewForm({ game, id, own }: Props) {
  const router = useRouter();
  const [rating, setRating] = useState(own?.rating ?? 0);
  const [body, setBody] = useState(own?.body ?? "");
  const [join, setJoin] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const [pending, start] = useTransition();

  function save(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    start(async () => {
      const r = await saveReview(game, id, rating, body);
      setJoin(!r.ok && Boolean(r.joinDiscord));
      setMessage(r.ok ? { text: own ? "Review updated." : "Thanks, your review is posted.", error: false } : { text: r.error, error: true });
      if (r.ok) router.refresh();
    });
  }

  function remove() {
    if (!window.confirm("Delete your review of this server?")) return;
    setMessage(null);
    start(async () => {
      const r = await deleteReview(game, id);
      if (r.ok) {
        setRating(0);
        setBody("");
        router.refresh();
      }
      setMessage(r.ok ? { text: "Review deleted.", error: false } : { text: r.error, error: true });
    });
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-3 border-b border-border p-5">
      <fieldset className="flex items-center gap-1">
        <legend className="sr-only">Your rating</legend>
        <span aria-hidden="true" className="mr-2 text-sm text-muted">{own ? "Your review" : "Your rating"}</span>
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="cursor-pointer rounded has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent-2">
            <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} className="sr-only" />
            <span className="sr-only">{n} {n === 1 ? "star" : "stars"}</span>
            <span aria-hidden="true" className={`px-0.5 text-2xl ${n <= rating ? "text-[#fbbf24]" : "text-surface-3"}`}>★</span>
          </label>
        ))}
      </fieldset>
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        required
        minLength={REVIEW_MIN_LENGTH}
        maxLength={REVIEW_MAX_LENGTH}
        rows={4}
        aria-label="Your review"
        placeholder="What is it like to play there?"
        className="w-full resize-y rounded-lg border border-border bg-surface-2 p-3 text-sm outline-none focus:border-border-strong"
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs text-subtle">
          {body.length}/{REVIEW_MAX_LENGTH} · at least {REVIEW_MIN_LENGTH} characters · shown with your Discord name
        </span>
        <span className="flex items-center gap-3">
          {own && (
            <button type="button" onClick={remove} disabled={pending} className="text-xs text-muted underline underline-offset-2 hover:text-foreground disabled:opacity-50">
              Delete
            </button>
          )}
          <button disabled={pending || rating === 0} className="shard btn-primary px-5 py-2.5 text-sm transition disabled:cursor-not-allowed disabled:opacity-50">
            {pending ? "Saving…" : own ? "Update review" : "Post review"}
          </button>
        </span>
      </div>
      {message && (
        <p role="status" className={`text-xs ${message.error ? "text-[#f87171]" : "text-live"}`}>
          {message.text}{" "}
          {join && (
            <a href={DISCORD_URL} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
              Join here
            </a>
          )}
        </p>
      )}
    </form>
  );
}
