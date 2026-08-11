-- Content Calendar Schema
-- Run this in your Supabase SQL editor when setting up a NEW project.
-- To move an EXISTING database onto this shape, see the migration at the bottom.
--
-- A post is one idea on one date: it targets one or more networks
-- (`platforms` text[]) and carries its own copy per network (`captions` jsonb,
-- keyed by platform). Media and comments are shared across every platform the
-- post goes out on.
--
-- A post also belongs to exactly one panel, via `group_slug`: null for the main
-- brand accounts, or a Facebook group's slug (e.g. 'wheeling-with-glorier').
-- The two never mix in one view — see src/config/panels.ts.

-- Posts table
create table if not exists posts (
  id uuid primary key default gen_random_uuid(),
  date date not null,
  platforms text[] not null default '{}'
    check (platforms <@ array['instagram', 'linkedin', 'facebook']),
  post_type text not null check (post_type in ('single', 'carousel', 'video')),
  captions jsonb not null default '{}',
  status text not null default 'draft' check (status in ('draft', 'in_review', 'approved', 'published')),
  group_slug text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on column posts.group_slug is
  'Facebook group these posts belong to; null = the main brand accounts.';

-- Post media table
create table if not exists post_media (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references posts(id) on delete cascade,
  file_url text not null,
  file_name text not null,
  file_type text not null,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- Comments table (threaded via parent_id)
create table if not exists comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references posts(id) on delete cascade,
  parent_id uuid references comments(id) on delete cascade,
  author_name text not null,
  content text not null,
  created_at timestamptz not null default now()
);

-- Indexes
create index if not exists posts_date_idx on posts(date);
create index if not exists posts_platforms_idx on posts using gin (platforms);
create index if not exists posts_group_slug_idx on posts (group_slug);
create index if not exists post_media_post_id_idx on post_media(post_id);
create index if not exists comments_post_id_idx on comments(post_id);
create index if not exists comments_parent_id_idx on comments(parent_id);

-- Updated_at trigger
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger posts_updated_at
  before update on posts
  for each row execute function update_updated_at();

-- Storage bucket (run separately or via Supabase dashboard)
-- insert into storage.buckets (id, name, public) values ('post-media', 'post-media', true);

-- RLS: Disable for now (no auth required)
alter table posts disable row level security;
alter table post_media disable row level security;
alter table comments disable row level security;

-- ─────────────────────────────────────────────────────────────────────────────
-- MIGRATION: single platform/caption  →  platforms[] + captions{}
--
-- Run this once against an existing database. It is written to be safe to run
-- on a table that still has the old `platform` text / `caption` text columns:
-- every existing row becomes a post targeting exactly the network it already
-- had, carrying its existing caption for that network. Nothing is lost.
--
-- Take a snapshot first (Supabase → Database → Backups) — dropping the old
-- columns in the last step is not reversible.
--
-- 1. Add the new columns.
-- alter table posts add column if not exists platforms text[] not null default '{}';
-- alter table posts add column if not exists captions jsonb not null default '{}';
--
-- 2. Carry the existing data across.
-- update posts
--    set platforms = array[platform],
--        captions  = jsonb_build_object(platform, coalesce(caption, ''))
--  where platforms = '{}';
--
-- 3. Verify before dropping anything — this should return zero rows.
-- select id, date, platform, platforms, captions from posts where platforms = '{}';
--
-- 4. Swap the constraints and index over.
-- alter table posts add constraint posts_platforms_check
--   check (platforms <@ array['instagram', 'linkedin', 'facebook']);
-- drop index if exists posts_platform_idx;
-- create index if not exists posts_platforms_idx on posts using gin (platforms);
--
-- 5. Only once the app is running happily on the new columns, drop the old ones.
-- alter table posts drop column platform;
-- alter table posts drop column caption;

-- ─────────────────────────────────────────────────────────────────────────────
-- MIGRATION: add the panel split (`group_slug`)
--
-- Additive and nullable, so it is safe to run against a live database ahead of
-- the code that uses it: every existing row stays null and keeps showing up in
-- the main calendar exactly as before.
--
-- alter table posts add column if not exists group_slug text;
-- create index if not exists posts_group_slug_idx on posts (group_slug);
-- comment on column posts.group_slug is
--   'Facebook group these posts belong to; null = the main brand accounts.';
--
-- Verify the split — main-account posts come back as null:
-- select group_slug, count(*) from posts group by group_slug;
