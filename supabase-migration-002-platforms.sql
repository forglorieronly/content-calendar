-- Migration 002 — Facebook support + per-platform captions
--
-- Run this once in your Supabase SQL editor if your `posts` table was created
-- from the original schema. Safe to re-run: every statement is idempotent.
--
-- After this runs, each post keeps three captions (Instagram / LinkedIn /
-- Facebook) and 'facebook' becomes a valid platform. Existing posts get their
-- current caption copied into the two new columns as a starting point.

-- 1. Per-platform caption columns.
alter table posts add column if not exists caption_linkedin text not null default '';
alter table posts add column if not exists caption_facebook text not null default '';

-- 2. Seed the new columns from the existing caption, so nothing looks empty.
update posts set caption_linkedin = caption where caption_linkedin = '';
update posts set caption_facebook = caption where caption_facebook = '';

-- 3. Allow 'facebook' as a platform.
alter table posts drop constraint if exists posts_platform_check;
alter table posts add constraint posts_platform_check
  check (platform in ('instagram', 'linkedin', 'facebook'));
