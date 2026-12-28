-- Teeter backend: one result per device per day, a small event funnel, and fact reports.
-- Everything lives in its own schema, `teeter`, so it can share a Supabase project with other
-- apps without touching their tables.
-- Only the Vercel functions (service role key, server side) can use it: the browser roles
-- (anon, authenticated) get no access at all, and Row Level Security is on with no policies.
--
-- After running this: Project Settings > Data API > Exposed schemas, add `teeter`.

create schema if not exists teeter;

create table if not exists teeter.runs (
  day        integer     not null check (day between 1 and 100000),
  device     text        not null check (char_length(device) between 8 and 64),
  orders     jsonb       not null,
  height     numeric(6,1) not null check (height between 0 and 500),
  outcome    text        not null check (outcome in ('collapse', 'topout')),
  true_tower boolean     not null default false,
  cracks     smallint    not null,
  sharp      smallint    not null,
  created_at timestamptz not null default now(),
  primary key (day, device)
);
create index if not exists runs_day_height on teeter.runs (day, height);

create table if not exists teeter.events (
  id     bigint generated always as identity primary key,
  day    integer not null,
  device text    not null check (char_length(device) between 8 and 64),
  name   text    not null check (char_length(name) <= 24),
  data   jsonb,
  at     timestamptz not null default now()
);
create index if not exists events_at on teeter.events (at);
create index if not exists events_name_day on teeter.events (name, day);

create table if not exists teeter.reports (
  id       bigint generated always as identity primary key,
  day      integer not null,
  device   text    not null check (char_length(device) between 8 and 64),
  item     text    not null check (char_length(item) <= 120),
  note     text             check (char_length(note) <= 400),
  at       timestamptz not null default now(),
  resolved boolean not null default false
);
create index if not exists reports_open on teeter.reports (resolved, at);

alter table teeter.runs    enable row level security;
alter table teeter.events  enable row level security;
alter table teeter.reports enable row level security;

-- Daily totals for the end screen ("you beat 81% today · 9% built a TRUE TOWER").
create or replace function teeter.day_stats(d integer)
returns table (players integer, avg_height numeric, true_towers integer, collapsed integer)
language sql stable set search_path = '' as $$
  select count(*)::int,
         coalesce(round(avg(height), 1), 0),
         (count(*) filter (where true_tower))::int,
         (count(*) filter (where outcome = 'collapse'))::int
  from teeter.runs where day = d;
$$;

create or replace function teeter.beat_count(d integer, h numeric)
returns table (players integer, below integer)
language sql stable set search_path = '' as $$
  select count(*)::int, (count(*) filter (where height < h))::int from teeter.runs where day = d;
$$;

-- Retention: results and events go after 12 months (the privacy page promises this).
create or replace function teeter.purge_old()
returns void language sql set search_path = '' as $$
  delete from teeter.events  where at < now() - interval '12 months';
  delete from teeter.runs    where created_at < now() - interval '12 months';
  delete from teeter.reports where at < now() - interval '12 months';
$$;

-- Access: the server's service role only
revoke all on schema teeter from public, anon, authenticated;
revoke all on all tables in schema teeter from public, anon, authenticated;
revoke all on all functions in schema teeter from public, anon, authenticated;
grant usage on schema teeter to service_role;
grant select, insert, update, delete on all tables in schema teeter to service_role;
grant usage, select on all sequences in schema teeter to service_role;
grant execute on all functions in schema teeter to service_role;

-- Run the cleanup daily: enable the pg_cron extension (Database > Extensions), then run once:
--   select cron.schedule('teeter-purge', '0 4 * * *', 'select teeter.purge_old()');
