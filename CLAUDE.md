# Content Calendar — project conventions

A React 19 + Vite + Tailwind v4 + Supabase app for planning Glorier's social
media calendar. Posts are placed on a month grid, edited in a modal, previewed
as they'll appear on each platform, and reviewed via comments.

## Branch workflow — read this first

**Always branch from the newest work, and merge finished work back into it.**

Note (Aug 2026): there is still no `main`. The repo's default branch is
`claude/content-calendar-app-IPcvD`, and it is many commits behind the deployed
app — it has no Facebook, no per-platform captions, and the old dark theme. The
current state lives at the tip of the stacked chain
(`per-platform-captions` → `monday-week-weekend-styling` → `drag-to-reschedule`
→ `glorier-branding`). **Check `git log --oneline <branch>` against the default
before branching**; branching from the default silently reverts months of work.
Consolidating that chain into a real `main` is still the outstanding fix.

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
- **One header control, four views.** `src/config/views.ts` lists what the header
  toggle offers: Instagram, LinkedIn, Facebook, and the "Wheeling with Glorier"
  Facebook group, side by side in a single row. A view is a network plus whose
  posts those are, so `App` holds exactly one piece of selection state (`viewId`,
  persisted to localStorage) rather than a workspace and a platform. There is
  deliberately **no** separate panel/workspace tab row — that was tried and
  removed as one control too many. Adding another group is one entry in `VIEWS`.
- **Two toggles, different jobs — don't merge them.** `ViewToggle` is the header
  control above and includes the group. `PlatformToggle` is used *only* inside
  `PostModal`, to switch which platform's caption you're editing, and must keep
  listing exactly the three real networks — a post cannot be "published to" a
  group view. It exports its three brand icons for `ViewToggle` to reuse.
- **The group split lives on `posts.group_slug`** — `null` for the brand
  accounts, the group's slug otherwise — and `usePosts` matches null with
  `IS NULL`, never `eq`, which never matches null. A post belongs to exactly one
  view, so group posts never appear in the brand calendar or its counts. In a
  group view the editor is locked to Facebook: `App` passes
  `platformOptions={[view.platform]}` and `PostModal` then hides the "Publish to"
  grid, the caption tabs and the preview's platform switcher.
- **A post is one idea with copy per network.** It targets several platforms at
  once (`platforms` text[]) and stores a caption per platform (`captions` jsonb).
  Read copy through `captionFor(post, platform)` — never `post.caption`, which no
  longer exists. Media and comments are shared across every platform the post
  goes out on, so an asset is uploaded once. The editor has a tab per platform
  and the live preview follows the tab you're editing.
- **Brand identity** in previews comes from `BRAND_NAME` / `BRAND_HANDLE` at the
  top of `src/components/PostPreview.tsx` — not hardcoded per component.
- **The header carries no logo.** It opens directly with the "Content Calendar"
  title and the view subtitle — no image, no divider. An earlier version pointed
  an `<img>` at `public/glorier-logo.svg`, but that file was never committed, so
  it rendered as a broken image everywhere; the mark was removed rather than
  restored. Do not add a logo back without an asset that is actually in `public/`,
  and do not substitute the old generic teal tile with the calendar glyph.
  Known loose end: `index.html` still points the favicon at
  `public/glorier-mark.svg`, which is also missing. The only file in `public/` is
  the purple Bolt scaffold favicon, which is not Glorier's — so this needs a real
  asset, not a swap.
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
  components/   Calendar, CalendarDay, PostModal, PostPreview, ViewToggle,
                PlatformToggle, CommentThread, StatusBadge, ErrorBoundary, icons
  config/       views — the header toggle's registry (network + group per view)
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
