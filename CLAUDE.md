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

A post has one date, one status, one set of media, and **three captions**:

| Platform  | Column             | Read via                        |
|-----------|--------------------|---------------------------------|
| Instagram | `caption`          | `captionFor(post, 'instagram')` |
| LinkedIn  | `caption_linkedin` | `captionFor(post, 'linkedin')`  |
| Facebook  | `caption_facebook` | `captionFor(post, 'facebook')`  |

Always read copy through `captionFor()` (`src/types/index.ts`) rather than touching
`post.caption` directly — rows created before the migration may be missing the newer
columns. The platform switcher above the preview drives both the preview *and* which
caption the editor's textarea is bound to.

`supabase-migration-002-platforms.sql` adds those columns and allows `'facebook'` as a
platform; it must be run in the Supabase SQL editor once per project.

## Adding a platform

1. `src/types/index.ts` — extend `Platform`, `PLATFORMS`, `PLATFORM_LABELS`,
   `CAPTION_FIELD`, `CAPTION_LIMITS`.
2. `src/components/icons.tsx` — add the mark and register it in `PLATFORM_ICONS`
   (both `PlatformToggle` and the preview switcher read from there).
3. `src/components/PostPreview.tsx` — add the renderer and dispatch to it.
4. A migration widening the `posts_platform_check` constraint and adding the caption column.

Never branch on `platform === 'instagram' ? … : 'LinkedIn'`; use `PLATFORM_LABELS`, or
a new platform silently renders as the wrong one.
