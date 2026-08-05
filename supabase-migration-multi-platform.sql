-- Migration: move posts from single-platform/single-caption to
-- multi-platform targeting with independent copy per platform.
-- Run this once against an existing database that still has the old
-- `platform` / `caption` columns.

alter table posts add column if not exists platforms text[] not null default '{}';
alter table posts add column if not exists captions jsonb not null default '{}'::jsonb;

update posts
set platforms = array[platform],
    captions = jsonb_build_object(platform, caption)
where platform is not null;

alter table posts drop column if exists platform;
alter table posts drop column if exists caption;

alter table posts add constraint posts_platforms_check
  check (platforms <@ array['instagram', 'linkedin', 'facebook']::text[]);

drop index if exists posts_platform_idx;
create index if not exists posts_platforms_idx on posts using gin(platforms);
