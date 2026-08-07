# Content Calendar — project conventions

A React 19 + Vite + Tailwind v4 + Supabase app for planning Glorier's social
media calendar. Posts are placed on a month grid, edited in a modal, previewed
as they'll appear on each platform, and reviewed via comments.

## Branch workflow — read this first

**Always branch from `main`, and merge finished work back into `main`.**

This repo previously accumulated a dozen `claude/*` branches that were never
merged. Because every new session branched from a stale default, the same
work — light theme, side-by-side preview, Facebook support — was rebuilt four
or five separate times and thrown away each time. If a change you're asked to
make appears to be "missing" from the codebase, check whether it already
exists on an unmerged branch (`git branch -r`) before rebuilding it.

## Settled design decisions

These are deliberate. Do not revert them, and do not re-derive them from
scratch — if a change seems to require undoing one, ask first.

- **Light theme.** The palette lives in the `@theme` block of `src/index.css`
  (`--color-surface: #F7F7F5`, `--color-surface-card: #FFFFFF`, …). Components
  reference the tokens (`bg-surface`, `border-border`, `text-gray-900`), never
  raw hex. There is intentionally no dark mode and no theme toggle.
- **The preview sits beside the editor**, not in a separate tab. `PostModal`
  uses `grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px]` with the preview column
  sticky, so edits are visible live while typing.
- **Three platforms**: `instagram`, `linkedin`, `facebook` (`src/types/index.ts`).
  `PlatformToggle` in the header filters the calendar; `PostPreview` renders a
  platform-accurate card for each.
- **A post is one idea with copy per network.** It targets several platforms at
  once (`platforms` text[]) and stores a caption per platform (`captions` jsonb).
  Read copy through `captionFor(post, platform)` — never `post.caption`, which no
  longer exists. Media and comments are shared across every platform the post
  goes out on, so an asset is uploaded once. The editor has a tab per platform
  and the live preview follows the tab you're editing.
- **Brand identity** in previews comes from `BRAND_NAME` / `BRAND_HANDLE` at the
  top of `src/components/PostPreview.tsx` — not hardcoded per component.
- **The Glorier logo is the app's mark.** The header shows the full horizontal
  wordmark from `public/glorier-logo.svg`, followed by a divider and the
  "Content Calendar / Team workspace" title; the browser tab uses the round G
  mark, `public/glorier-mark.svg`. Both are referenced by URL from `public/` so
  they can be replaced without touching code. Do not reintroduce the old generic
  teal tile with the calendar glyph.
- **Media frames size themselves to the asset.** Previews read each image's real
  dimensions on load and set the frame's `aspectRatio` from them, clamped to
  each platform's real bounds, with `object-contain`. Never reintroduce a fixed
  `aspect-square` / `aspect-video` with `object-cover` — it crops the asset the
  user is trying to review.
- **Captions wrap.** Preview caption elements carry `whitespace-pre-wrap
  break-words` so typed line breaks survive and long unbroken strings wrap
  instead of overflowing the card.

## Layout

```
src/
  components/   Calendar, CalendarDay, PostModal, PostPreview, PlatformToggle,
                CommentThread, StatusBadge, ErrorBoundary, icons
  hooks/        usePosts, useComments — all Supabase reads/writes
  lib/          supabase client, toast, confirm, format, useModalA11y
  types/        Platform, PostType, PostStatus, Post, PostMedia, Comment + labels
```

Database schema and the migration notes live in `supabase-schema.sql`.
Environment variables are documented in `.env.example`.

## Commands

```
npm run dev      # Vite dev server
npm run build    # tsc -b && vite build
npm run lint     # eslint
```
