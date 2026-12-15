-- Claimable server pages. Applied to the Supabase project "server-ranks" as migration `server_claims`.
-- Only the site's server code touches this schema (through the pooled Postgres connection);
-- the anon and authenticated API roles have no access.
create schema if not exists claims;
revoke all on schema claims from anon, authenticated;

-- A member who has started claiming a server. They prove they run it by adding `token` to the
-- server's own config (`sets ggshard_verify "<token>"`), which the public server list then shows.
create table claims.pending (
  user_id uuid not null references auth.users(id) on delete cascade,
  game text not null,
  ext_id text not null,
  token text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, game, ext_id)
);

-- A verified owner and everything they can customise. One owner per server.
create table claims.server (
  game text not null,
  ext_id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  discord_id text,
  -- The server's name when last saved, so the manage page still works while it is offline.
  server_name text not null default '',
  verified_at timestamptz not null default now(),
  description text not null default '' check (char_length(description) <= 500),
  discord text not null default '',
  website text not null default '',
  banner text not null default '',
  framework text not null default '',
  style text not null default '',
  whitelist boolean,
  voice boolean,
  -- Vote webhook. The URL is a secret and is never sent back to the browser.
  vote_webhook_url text not null default '',
  vote_secret text not null,
  vote_last_sent_at timestamptz,
  vote_last_error text,
  -- SHA-256 of the owner's API key (the key itself is shown once).
  api_key_hash text,
  updated_at timestamptz not null default now(),
  primary key (game, ext_id)
);
create unique index claim_api_key on claims.server (api_key_hash) where api_key_hash is not null;
create index claim_user on claims.server (user_id);

alter table claims.pending enable row level security;
alter table claims.server enable row level security;

-- Public, read-only: the parts of a profile every visitor sees anyway. Never the webhook or keys.
create or replace function public.server_profiles(p_game text)
returns table (
  ext_id text, description text, discord text, website text, banner text,
  framework text, style text, whitelist boolean, voice boolean
)
language sql stable security definer set search_path = ''
as $$
  select c.ext_id, c.description, c.discord, c.website, c.banner, c.framework, c.style, c.whitelist, c.voice
  from claims.server c where c.game = p_game
$$;
revoke all on function public.server_profiles(text) from public;
grant execute on function public.server_profiles(text) to anon, authenticated;
