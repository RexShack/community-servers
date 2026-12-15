-- Member server reports. Not applied yet: run this as a Supabase migration named `server_reports`.
-- Only the site's server code touches this schema (through the pooled Postgres connection);
-- the anon and authenticated API roles have no access.
create schema if not exists reports;
revoke all on schema reports from anon, authenticated;

create table reports.report (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  game text not null,
  ext_id text not null,
  -- The server's name when it was reported, so the admin can still tell what it was after it goes offline.
  server_name text not null default '',
  reason text not null check (char_length(reason) between 10 and 500),
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  created_at timestamptz not null default now(),
  handled_by text,
  handled_at timestamptz
);

-- A member can have one open report per server; they can report it again once an admin has handled it.
create unique index report_one_open on reports.report (user_id, game, ext_id) where status = 'open';
create index report_status_time on reports.report (status, created_at desc);

alter table reports.report enable row level security;
