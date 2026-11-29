-- Run once in this project's Supabase SQL Editor.
begin;
create table if not exists public.path_activities (
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 source text not null check (source in ('website','instincts')),
 external_id text not null check (length(external_id) between 1 and 240),
 date date not null,
 module text not null check (module in ('aptitude','engineering','gym','habits','conversation')),
 title text not null check (length(title) between 1 and 500),
 status text not null check (status in ('pending','in-progress','completed','partial','skipped','logged')),
 minutes numeric not null default 0 check (minutes between 0 and 1440),
 details jsonb not null default '{}'::jsonb check (jsonb_typeof(details) = 'object' and octet_length(details::text) < 50000),
 updated_at timestamptz not null default now(),
 primary key(user_id,source,external_id)
);
create index if not exists path_activities_day on public.path_activities(user_id,date desc);
alter table public.path_activities enable row level security;
revoke all on public.path_activities from anon;
grant select, insert, update, delete on public.path_activities to authenticated;
drop policy if exists own_activities on public.path_activities;
create policy own_activities on public.path_activities for all to authenticated
 using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create table if not exists public.path_backups (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 created_at timestamptz not null default now(),
 payload jsonb not null check (jsonb_typeof(payload)='object' and octet_length(payload::text)<20000000)
);
alter table public.path_backups enable row level security;
revoke all on public.path_backups from anon;
grant select, insert on public.path_backups to authenticated;
drop policy if exists read_own_backups on public.path_backups;
create policy read_own_backups on public.path_backups for select to authenticated using ((select auth.uid())=user_id);
drop policy if exists insert_own_backups on public.path_backups;
create policy insert_own_backups on public.path_backups for insert to authenticated with check ((select auth.uid())=user_id);
create table if not exists public.path_weekly_scoreboard (
 user_id uuid not null references auth.users(id) on delete cascade,
 row_id text not null,
 week_start date not null,
 module text not null,
 planned integer not null check (planned>=0),
 completed integer not null check (completed>=0),
 notes text not null default '',
 updated_at timestamptz not null default now(),
 primary key(user_id,row_id)
);
alter table public.path_weekly_scoreboard enable row level security;
revoke all on public.path_weekly_scoreboard from anon;
grant select on public.path_weekly_scoreboard to authenticated;
drop policy if exists own_scoreboard on public.path_weekly_scoreboard;
create policy own_scoreboard on public.path_weekly_scoreboard for select to authenticated using ((select auth.uid())=user_id);
commit;
