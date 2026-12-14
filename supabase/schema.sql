-- Gym Log database schema (reference)
--
-- This file mirrors the schema that is ALREADY running in the Supabase
-- project (checked against information_schema, pg_policies, pg_constraint
-- and pg_indexes). It is documentation for people setting up a NEW project.
-- Do NOT run it on the existing database: the tables and policies exist.
--
-- Note: routines.id uses uuid_generate_v4(), which needs the "uuid-ossp"
-- extension (enabled by default on Supabase projects).

-- ─────────────────────────────────────────────────────────────
-- Tables
-- ─────────────────────────────────────────────────────────────

create table if not exists activities (
  id uuid not null default gen_random_uuid() primary key,
  created_at timestamp with time zone not null default timezone('utc'::text, now()),
  date date not null,
  activity_ids text[] not null,            -- muscle groups, e.g. {'chest','triceps'}
  is_cardio boolean default false,
  cardio_time numeric,                     -- minutes
  cardio_distance numeric,                 -- km
  user_id uuid not null default auth.uid() references auth.users (id),
  exercises jsonb default '[]'::jsonb      -- reserved for the planned "log from worksheet" feature; not used by the app yet
);

create table if not exists routines (
  id uuid not null default uuid_generate_v4() primary key,
  user_id uuid not null references auth.users (id),  -- set by the app on insert
  name text not null,
  exercises jsonb default '[]'::jsonb,     -- [{ id, name, sets, reps, weights: [kg for each set] }]
  created_at timestamp with time zone not null default timezone('utc'::text, now()),
  is_archived boolean default false,
  archived_at timestamp with time zone
);

-- ─────────────────────────────────────────────────────────────
-- Row Level Security: each user only sees and changes their own rows
-- ─────────────────────────────────────────────────────────────
-- For UPDATE and ALL policies without WITH CHECK, Postgres reuses the USING
-- expression as the check on the new row, so users cannot reassign rows.

alter table activities enable row level security;
alter table routines enable row level security;

create policy "Users can insert their own logs" on activities
  for insert to authenticated with check (auth.uid() = user_id);
create policy "Users can view their own logs" on activities
  for select to authenticated using (auth.uid() = user_id);
create policy "Users can update their own logs" on activities
  for update to authenticated using (auth.uid() = user_id);
create policy "Users can delete their own logs" on activities
  for delete to authenticated using (auth.uid() = user_id);

create policy "Users can manage their own routines" on routines
  for all using (auth.uid() = user_id);

-- ─────────────────────────────────────────────────────────────
-- Indexes and data-integrity rules
-- (applied to the production database after cleaning the one row that
-- violated them)
-- ─────────────────────────────────────────────────────────────

-- Speeds up the history query once there are many workouts
create index if not exists activities_user_date_idx
  on activities (user_id, date desc);

-- Cardio values are never negative
alter table activities add constraint activities_cardio_non_negative
  check (coalesce(cardio_time, 0) >= 0 and coalesce(cardio_distance, 0) >= 0);

-- Time and distance only exist when the workout is flagged as cardio
alter table activities add constraint activities_cardio_only_when_flagged
  check (coalesce(is_cardio, false) or (cardio_time is null and cardio_distance is null));
