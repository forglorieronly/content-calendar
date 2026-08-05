-- Content Calendar Schema
-- Run this in your Supabase SQL editor when setting up a NEW project.
--
-- This file mirrors the live schema. A post is one idea on one date: it targets
-- one or more networks (`platforms` text[]) and carries a caption per network
-- (`captions` jsonb, keyed by platform). Media and comments are shared across
-- every platform the post goes out on.

-- Posts table
create table if not exists posts (
  id uuid primary key default gen_random_uuid(),
  date date not null,
  platforms text[] not null default '{}'
    check (platforms <@ array['instagram', 'linkedin', 'facebook']),
  post_type text not null check (post_type in ('single', 'carousel', 'video')),
  captions jsonb not null default '{}',
  status text not null default 'draft' check (status in ('draft', 'in_review', 'approved', 'published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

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
create index if not exists posts_status_idx on posts(status);
-- GIN so `platforms @> '{instagram}'` (the calendar's platform filter) stays fast.
create index if not exists posts_platforms_idx on posts using gin(platforms);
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

drop trigger if exists posts_updated_at on posts;
create trigger posts_updated_at
  before update on posts
  for each row execute function update_updated_at();

-- Storage bucket (run separately or via Supabase dashboard)
-- insert into storage.buckets (id, name, public) values ('post-media', 'post-media', true);

-- RLS: enabled with permissive policies (no auth in this app yet).
alter table posts enable row level security;
alter table post_media enable row level security;
alter table comments enable row level security;

create policy "Allow all access to posts" on posts for all using (true) with check (true);
create policy "Allow all access to post_media" on post_media for all using (true) with check (true);
create policy "Allow all access to comments" on comments for all using (true) with check (true);
