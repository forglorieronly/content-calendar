# Content Calendar — working notes

React 19 + TypeScript + Vite + Tailwind v4, with Supabase for data and media storage.

## Design invariants

These three rules have been broken by well-meaning refactors before. Treat them as
requirements, not preferences, and do not "restore" the old behaviour.

### 1. The app is light themed. There is no dark theme.

Surfaces are white/near-white, text is dark. Do **not** add a dark theme, a
`prefers-color-scheme` branch, a `data-theme` attribute, `dark:` variants, or a theme
toggle. If the UI starts looking dark, something has regressed — fix it, don't embrace it.

### 2. All colour comes from the tokens in `src/index.css`.

Components must not hardcode hex values, and must not use Tailwind's raw gray palette
(`text-gray-400`, `bg-gray-100`, …). Use the semantic tokens:

- surfaces — `bg-page`, `bg-surface`, `bg-surface-inset`, `bg-surface-card`, `bg-surface-hover`
- text — `text-ink`, `text-ink-muted`, `text-ink-faint`
- borders — `border-border`, `border-border-muted`, `border-border-strong`
- brand — `bg-brand-teal-strong text-white` for filled buttons, `border-brand-teal` /
  `bg-brand-teal-tint` for selected states, `text-brand-teal-hover` for teal text

`text-white` is only ever correct on top of a teal, red, or black fill. Teal that
carries label text uses `brand-teal-strong`, not `brand-teal`, for contrast.

The one deliberate exception is `src/components/PostPreview.tsx`: those cards imitate
Instagram / LinkedIn / Facebook, so they use each platform's real colours on white.

### 3. The live preview sits **beside** the editor and is always mounted.

In `PostModal.tsx`, `PostEditor` renders a two-column grid at ≥1024px
(`useMediaQuery(WIDE_EDITOR_QUERY)`): form on the left, `PreviewPanel` in a permanent
right-hand column. The preview must not be behind a tab, must not unmount when you
switch to Comments, and must not be hidden with CSS only.

Below 1024px — and only there — the preview falls back to being a third tab. When the
viewport crosses back over the breakpoint the `preview` tab is dropped and the pane
returns; see the `isWide` effect in `PostEditor`.

## Per-platform captions

A post is **one row that can target several networks**, with **one caption per network**.
There is no `platform` (singular) or `caption` (singular) column — do not reintroduce them.

| Column      | Type    | Notes                                                        |
|-------------|---------|--------------------------------------------------------------|
| `platforms` | `text[]`| Which networks this post goes out on. Check-constrained.      |
| `captions`  | `jsonb` | Copy keyed by platform, e.g. `{"instagram": "…", "linkedin": "…"}` |

- Read copy with `captionFor(post, platform)` (`src/types/index.ts`), never
  `post.captions[p]` directly — a platform may have no entry yet.
- Filter by platform with `.contains('platforms', [platform])` in `usePosts`, not `.eq()`.
- The calendar's platform toggle decides which caption the chips and list rows display;
  the switcher above the preview decides which one the editor's textarea is bound to.
- The editor's "Publish To" control edits `platforms`, and enforces at least one — a post
  with an empty array disappears from every filter.
- Media and comments are shared across all of a post's platforms.

`supabase-schema.sql` mirrors the live schema and is for **new** projects only. The live
database is the source of truth; check it with the Supabase MCP tools before assuming a
column exists.

## Adding a platform

1. `src/types/index.ts` — extend `Platform`, `PLATFORMS`, `PLATFORM_LABELS`, `CAPTION_LIMITS`.
2. `src/components/icons.tsx` — add the mark and register it in `PLATFORM_ICONS`
   (`PlatformToggle`, the "Publish To" control and the preview switcher all read from there).
3. `src/components/PostPreview.tsx` — add the renderer and dispatch to it.
4. Widen the `posts_platforms_check` constraint in Postgres. No new column is needed —
   `captions` is a jsonb map, so it absorbs the new key for free.

Never branch on `platform === 'instagram' ? … : 'LinkedIn'`; use `PLATFORM_LABELS`, or
a new platform silently renders as the wrong one.
