-- Content Calendar Schema
-- Run this in your Supabase SQL editor

-- Posts table
create table if not exists posts (
  id uuid primary key default gen_random_uuid(),
  date date not null,
  platform text not null check (platform in ('instagram', 'linkedin')),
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
create index if not exists posts_status_idx on posts(status);
create index if not exists posts_platform_date_idx on posts(platform, date);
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

-- Storage bucket for uploaded post media
insert into storage.buckets (id, name, public)
values ('post-media', 'post-media', true)
on conflict (id) do nothing;

-- RLS: enabled, but with an open policy — there's no login in this app yet,
-- so the anon key needs full access for the app to work at all. This isn't
-- a real access boundary; it just satisfies Supabase's "RLS disabled"
-- warning and gives us a place to tighten policies later if auth is added.
alter table posts enable row level security;
alter table post_media enable row level security;
alter table comments enable row level security;

drop policy if exists "Allow all access to posts" on posts;
create policy "Allow all access to posts" on posts for all using (true) with check (true);

drop policy if exists "Allow all access to post_media" on post_media;
create policy "Allow all access to post_media" on post_media for all using (true) with check (true);

drop policy if exists "Allow all access to comments" on comments;
create policy "Allow all access to comments" on comments for all using (true) with check (true);

-- Storage RLS: storage.objects has RLS enabled by default in Supabase and
-- needs its own policies, independent of the table policies above — without
-- these, media uploads/deletes via the anon key will fail with 403s.
drop policy if exists "Public read access on post-media" on storage.objects;
create policy "Public read access on post-media"
  on storage.objects for select
  using (bucket_id = 'post-media');

drop policy if exists "Public insert access on post-media" on storage.objects;
create policy "Public insert access on post-media"
  on storage.objects for insert
  with check (bucket_id = 'post-media');

drop policy if exists "Public update access on post-media" on storage.objects;
create policy "Public update access on post-media"
  on storage.objects for update
  using (bucket_id = 'post-media');

drop policy if exists "Public delete access on post-media" on storage.objects;
create policy "Public delete access on post-media"
  on storage.objects for delete
  using (bucket_id = 'post-media');
