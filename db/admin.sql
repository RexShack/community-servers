-- Site administration. Applied to the Supabase project "server-ranks" as migration `site_admin`.
-- Only the site's server code touches this schema (through the pooled Postgres connection);
-- the anon and authenticated API roles have no access. Members are identified by Discord user id.
create schema if not exists site_admin;
revoke all on schema site_admin from anon, authenticated;

-- 'owner' can add and remove admins; 'admin' can do everything else.
create table site_admin.admin (
  discord_id text primary key check (discord_id ~ '^\d{15,22}$'),
  role text not null default 'admin' check (role in ('owner', 'admin')),
  note text not null default '',
  added_by text,
  created_at timestamptz not null default now()
);

-- People who can't boost.
create table site_admin.ban (
  discord_id text primary key check (discord_id ~ '^\d{15,22}$'),
  reason text not null default '',
  created_by text not null,
  created_at timestamptz not null default now()
);

-- Servers hidden from the site, or featured on their game page.
create table site_admin.server_flag (
  game text not null,
  ext_id text not null,
  name text not null default '',
  hidden boolean not null default false,
  featured boolean not null default false,
  updated_by text not null,
  updated_at timestamptz not null default now(),
  primary key (game, ext_id)
);

-- The site-wide banner (a single row).
create table site_admin.announcement (
  id int primary key default 1 check (id = 1),
  message text not null default '',
  link text not null default '',
  enabled boolean not null default false,
  updated_by text,
  updated_at timestamptz not null default now()
);

create table site_admin.audit (
  id bigint generated always as identity primary key,
  actor_id text not null,
  actor_name text not null default '',
  action text not null,
  detail text not null default '',
  created_at timestamptz not null default now()
);

alter table site_admin.admin enable row level security;
alter table site_admin.ban enable row level security;
alter table site_admin.server_flag enable row level security;
alter table site_admin.announcement enable row level security;
alter table site_admin.audit enable row level security;

-- Public, read-only views of what every visitor sees anyway. Read through Supabase's REST API so
-- cached page renders don't need the Postgres pool.
create or replace function public.site_server_flags(p_game text)
returns table (ext_id text, hidden boolean, featured boolean)
language sql stable security definer set search_path = ''
as $$
  select f.ext_id, f.hidden, f.featured from site_admin.server_flag f
  where f.game = p_game and (f.hidden or f.featured)
$$;
revoke all on function public.site_server_flags(text) from public;
grant execute on function public.site_server_flags(text) to anon, authenticated;

create or replace function public.site_announcement()
returns table (message text, link text)
language sql stable security definer set search_path = ''
as $$
  select a.message, a.link from site_admin.announcement a where a.enabled and a.message <> ''
$$;
revoke all on function public.site_announcement() from public;
grant execute on function public.site_announcement() to anon, authenticated;

-- The first owner.
insert into site_admin.admin (discord_id, role, note) values ('772770321731420170', 'owner', 'Site owner')
on conflict (discord_id) do update set role = 'owner';

-- Discord webhooks for boost alerts (migration `site_admin_webhooks`). `game` null = every game.
-- The URL is a secret: anyone holding it can post to that channel.
create table site_admin.webhook (
  id bigint generated always as identity primary key,
  label text not null,
  url text not null,
  game text,
  show_member boolean not null default false,
  enabled boolean not null default true,
  created_by text not null,
  created_at timestamptz not null default now(),
  last_sent_at timestamptz,
  last_error text
);
alter table site_admin.webhook enable row level security;

-- Webhooks can send boost alerts or member server reports (migration `site_admin_webhook_kind`).
alter table site_admin.webhook
  add column if not exists kind text not null default 'boost' check (kind in ('boost', 'report'));
