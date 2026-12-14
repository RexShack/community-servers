-- Member reviews. Applied to the Supabase project "server-ranks" as migration `member_reviews`.
-- Only the site's server code touches this schema (through the pooled Postgres connection);
-- the anon and authenticated API roles have no access.
create schema if not exists reviews;
revoke all on schema reviews from anon, authenticated;

-- One review per member per server; posting again edits it.
create table reviews.review (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  game text not null,
  ext_id text not null,
  rating smallint not null check (rating between 1 and 5),
  body text not null check (char_length(body) between 20 and 1000),
  -- Set by an admin. A hidden review isn't shown or counted.
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, game, ext_id)
);

create index review_server_time on reviews.review (game, ext_id, created_at desc);
create index review_time on reviews.review (created_at desc);

alter table reviews.review enable row level security;

-- Public, read-only rating averages for the server lists (migration `review_stats_rpc`). Only totals
-- leave the database, and hidden reviews don't count.
create or replace function public.review_stats(p_game text)
returns table (ext_id text, average float8, reviews int)
language sql stable security definer set search_path = ''
as $$
  select r.ext_id, avg(r.rating)::float8, count(*)::int from reviews.review r
  where r.game = p_game and not r.hidden
  group by r.ext_id
$$;
revoke all on function public.review_stats(text) from public;
grant execute on function public.review_stats(text) to anon, authenticated;
