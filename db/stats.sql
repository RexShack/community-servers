-- Stats history schema. Applied to the Supabase project "server-ranks" as migration
-- `stats_history`. Kept here so the schema lives with the code that writes it.
create schema if not exists stats;
revoke all on schema stats from anon, authenticated;

-- One row per server that has ever been in a game's top list.
create table stats.server (
  id serial primary key,
  game text not null,
  ext_id text not null,
  name text not null,
  first_seen timestamptz not null default now(),
  last_ranked timestamptz not null default now(),
  unique (game, ext_id)
);

-- One row per game per 15-minute slot: totals for the whole game.
create table stats.snapshot (
  game text not null,
  taken_at timestamptz not null,
  servers integer not null,
  players integer not null,
  primary key (game, taken_at)
);

-- Raw samples, kept 8 days. players null = the server wasn't in the public list (offline).
create table stats.sample (
  server_id integer not null references stats.server(id) on delete cascade,
  taken_at timestamptz not null,
  players smallint,
  max_players smallint,
  rank smallint,
  primary key (server_id, taken_at)
);
create index sample_taken_at on stats.sample (taken_at);

-- Hourly rollup, kept 35 days.
create table stats.hourly (
  server_id integer not null references stats.server(id) on delete cascade,
  hour timestamptz not null,
  samples smallint not null,
  online smallint not null,
  avg_players real,
  peak_players smallint,
  best_rank smallint,
  primary key (server_id, hour)
);
create index hourly_hour on stats.hourly (hour);

-- Daily rollup, kept indefinitely.
create table stats.daily (
  server_id integer not null references stats.server(id) on delete cascade,
  day date not null,
  samples smallint not null,
  online smallint not null,
  avg_players real,
  peak_players smallint,
  best_rank smallint,
  primary key (server_id, day)
);

alter table stats.server enable row level security;
alter table stats.snapshot enable row level security;
alter table stats.sample enable row level security;
alter table stats.hourly enable row level security;
alter table stats.daily enable row level security;
