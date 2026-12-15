-- Member boosts. Applied to the Supabase project "server-ranks" as migrations `member_boosts` and
-- `member_boosts_stack` (free boosts stack: all 3 can go on one server).
-- Only the site's server code touches this schema (through the pooled Postgres connection);
-- the anon and authenticated API roles have no access.
create schema if not exists boosts;
revoke all on schema boosts from anon, authenticated;

-- One row per boost. `kind` leaves room for paid boosts later; only 'free' is used today.
create table boosts.boost (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  game text not null,
  ext_id text not null,
  kind text not null default 'free' check (kind in ('free', 'paid')),
  amount smallint not null default 1 check (amount > 0),
  -- The UTC day the boost counts against, for the daily allowance.
  day date not null default (now() at time zone 'utc')::date,
  -- Salted SHA-256 of the client IP, for the per-network daily cap. Never the raw IP.
  ip_hash text,
  created_at timestamptz not null default now()
);

create index boost_server_time on boosts.boost (game, ext_id, created_at);
create index boost_game_time on boosts.boost (game, created_at);
create index boost_user_day on boosts.boost (user_id, day);
create index boost_ip_day on boosts.boost (ip_hash, day) where ip_hash is not null;

alter table boosts.boost enable row level security;

-- Spend one free boost, atomically. Locks per member (and per network) so parallel requests
-- can't go over the allowance. Returns the outcome and how many free boosts are left today.
create or replace function boosts.give_free(
  p_user uuid, p_game text, p_ext_id text, p_ip_hash text, p_daily int, p_ip_daily int
) returns table (status text, left_today int)
language plpgsql
set search_path = ''
as $$
declare
  today date := (now() at time zone 'utc')::date;
  used int;
  ip_used int;
begin
  perform pg_advisory_xact_lock(hashtextextended('boost:user:' || p_user::text, 0));
  select count(*) into used from boosts.boost b where b.user_id = p_user and b.day = today and b.kind = 'free';
  if used >= p_daily then
    return query select 'limit'::text, 0;
    return;
  end if;
  if p_ip_hash is not null then
    perform pg_advisory_xact_lock(hashtextextended('boost:ip:' || p_ip_hash, 0));
    select count(*) into ip_used from boosts.boost b where b.ip_hash = p_ip_hash and b.day = today and b.kind = 'free';
    if ip_used >= p_ip_daily then
      return query select 'ip_limit'::text, p_daily - used;
      return;
    end if;
  end if;
  insert into boosts.boost (user_id, game, ext_id, ip_hash, day) values (p_user, p_game, p_ext_id, p_ip_hash, today);
  return query select 'ok'::text, p_daily - used - 1;
end
$$;
revoke all on function boosts.give_free(uuid, text, text, text, int, int) from public, anon, authenticated;

-- Public, read-only boost totals per server (migration `boost_counts_rpc`). The site reads these
-- through Supabase's REST API so cached page renders don't need the Postgres pool.
create or replace function public.boost_counts(p_game text, p_days int default 30)
returns table (ext_id text, boosts int)
language sql
stable
security definer
set search_path = ''
as $$
  select b.ext_id, sum(b.amount)::int
  from boosts.boost b
  where b.game = p_game and b.created_at > now() - make_interval(days => least(greatest(p_days, 1), 365))
  group by b.ext_id
$$;
revoke all on function public.boost_counts(text, int) from public;
grant execute on function public.boost_counts(text, int) to anon, authenticated;
