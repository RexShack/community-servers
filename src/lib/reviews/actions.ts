"use server";

// Every exported function here is a public endpoint: each one must check who is calling.
import { updateTag } from "next/cache";
import { isGameId } from "../games";
import { getServer } from "../servers";
import { sql, withTimeout } from "../db";
import { getMember } from "../supabase/server";
import { discordId, getMembership } from "../boosts/membership";
import { MIN_DISCORD_ACCOUNT_AGE_DAYS } from "../boosts/config";
import { REVIEWS_TAG } from "./queries";
import { REVIEW_MAX_LENGTH, REVIEW_MIN_LENGTH, REVIEWS_PER_DAY } from "./config";

export type ReviewResult = { ok: true } | { ok: false; error: string; joinDiscord?: boolean };

const validServer = (game: string, id: string) => isGameId(game) && typeof id === "string" && id.length > 0 && id.length <= 120;

/** Post a review, or replace the one this member already left on the server. */
export async function saveReview(game: string, id: string, rating: number, body: string): Promise<ReviewResult> {
  const user = await getMember();
  if (!user) return { ok: false, error: "Sign in to leave a review." };
  if (!isGameId(game) || !validServer(game, id)) return { ok: false, error: "Unknown server." };
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return { ok: false, error: "Choose a rating from 1 to 5 stars." };
  // Forms send line breaks as \r\n; count and store them as one character, and cap blank runs.
  const text = typeof body === "string" ? body.replace(/\r\n?/g, "\n").replace(/\n{3,}/g, "\n\n").trim() : "";
  if (text.length < REVIEW_MIN_LENGTH || text.length > REVIEW_MAX_LENGTH) {
    return { ok: false, error: `Reviews need ${REVIEW_MIN_LENGTH} to ${REVIEW_MAX_LENGTH} characters.` };
  }

  // Same rules as boosting: Discord sign-in, not a brand new account, and in our server.
  const discord = discordId(user);
  if (!discord) return { ok: false, error: "Sign in with Discord to leave a review." };
  const createdAt = Number((BigInt(discord) >> BigInt(22)) + BigInt(1420070400000));
  if ((Date.now() - createdAt) / 86_400_000 < MIN_DISCORD_ACCOUNT_AGE_DAYS) {
    return { ok: false, error: `Your Discord account needs to be at least ${MIN_DISCORD_ACCOUNT_AGE_DAYS} days old to review.` };
  }
  const membership = await getMembership(discord);
  if (membership === "not_member") return { ok: false, error: "Join our Discord server to leave a review.", joinDiscord: true };
  if (membership === "unknown") return { ok: false, error: "We couldn't check your Discord membership. Try again in a minute." };

  const db = sql();
  if (!db) return { ok: false, error: "Reviews are unavailable right now." };
  try {
    const [ban] = await withTimeout(db`select 1 from site_admin.ban where discord_id = ${discord}`);
    if (ban) return { ok: false, error: "Your account can't post reviews." };

    const [existing] = await withTimeout(
      db`select 1 from reviews.review where user_id = ${user.id}::uuid and game = ${game} and ext_id = ${id}`,
    );
    if (!existing) {
      // A new review needs a real, listed server. Editing still works while it's offline.
      if (!(await getServer(game, id))) return { ok: false, error: "That server isn't online right now, so it can't be reviewed." };
      const [day] = await withTimeout(
        db<{ n: number }[]>`
          select count(*)::int as n from reviews.review
          where user_id = ${user.id}::uuid and created_at >= date_trunc('day', now(), 'UTC')`,
      );
      if (day.n >= REVIEWS_PER_DAY) return { ok: false, error: "You've posted all your reviews for today. Try again tomorrow." };
    }

    // `hidden` is left alone on edit, so editing can't undo an admin's decision.
    await withTimeout(db`
      insert into reviews.review (user_id, game, ext_id, rating, body)
      values (${user.id}::uuid, ${game}, ${id}, ${rating}, ${text})
      on conflict (user_id, game, ext_id)
      do update set rating = excluded.rating, body = excluded.body, updated_at = now()`);
    updateTag(REVIEWS_TAG);
    return { ok: true };
  } catch (e) {
    console.error("saveReview failed", e);
    return { ok: false, error: "Something went wrong. Try again." };
  }
}

/** Delete your own review. Hidden ones stay, so deleting and reposting can't get round moderation. */
export async function deleteReview(game: string, id: string): Promise<ReviewResult> {
  const user = await getMember();
  if (!user) return { ok: false, error: "Sign in first." };
  const db = sql();
  if (!db || !validServer(game, id)) return { ok: false, error: "Something went wrong. Try again." };
  try {
    await withTimeout(db`
      delete from reviews.review
      where user_id = ${user.id}::uuid and game = ${game} and ext_id = ${id} and not hidden`);
    updateTag(REVIEWS_TAG);
    return { ok: true };
  } catch (e) {
    console.error("deleteReview failed", e);
    return { ok: false, error: "Something went wrong. Try again." };
  }
}
