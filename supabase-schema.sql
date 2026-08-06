-- Content Calendar Schema
-- Run this in your Supabase SQL editor

-- Posts table
create table if not exists posts (
  id uuid primary key default gen_random_uuid(),
  date date not null,
  platform text not null check (platform in ('instagram', 'linkedin', 'facebook')),
  post_type text not null check (post_type in ('single', 'carousel', 'video')),
  caption text not null default '',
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
create index if not exists posts_platform_idx on posts(platform);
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

-- Migration: if you already ran this schema before Facebook support was added,
-- run this against your existing database to widen the platform constraint:
-- alter table posts drop constraint posts_platform_check;
-- alter table posts add constraint posts_platform_check check (platform in ('instagram', 'linkedin', 'facebook'));
