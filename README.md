# Content Calendar

A team content calendar for planning Instagram, LinkedIn, and Facebook posts — monthly
grid, per-day post editor with a live platform preview, media uploads, statuses, and
threaded comments. React 19 + TypeScript + Vite + Tailwind v4, backed by Supabase.

## Setup

```bash
npm install
cp .env.example .env    # fill in your Supabase project URL + anon key
npm run dev
```

In your Supabase project:

1. Run `supabase-schema.sql` in the SQL editor — **new projects only**. It mirrors the
   existing schema; running it against a live project is not needed and not safe.
2. Create a public storage bucket named `post-media` for uploads.

Scripts: `npm run dev`, `npm run build`, `npm run lint`, `npm run preview`.

## How posts work

A post is one idea on one date. It carries a status, a post type, one shared set of
media — and it can go out on **several networks at once** (`platforms`), each with its
**own caption** (`captions`), so the same idea can be worded differently for Instagram,
LinkedIn, and Facebook.

"Publish To" in the editor picks the networks. The switcher above the live preview picks
which one you're previewing and writing copy for — all three are always available there,
so you can draft a caption before committing the post to that network.

## Design invariants

Three rules that must survive future changes (see `CLAUDE.md` for the full detail):

1. **The app is light themed.** There is no dark theme and no theme toggle — don't add
   `dark:` variants or a `prefers-color-scheme` branch.
2. **All colour comes from the tokens in `src/index.css`.** No raw hex and no
   `text-gray-*` / `bg-gray-*` in components. The platform preview cards are the one exception,
   since they imitate the real networks.
3. **The live preview sits beside the editor and is always mounted** at ≥1024px. It is
   not a tab, and it must stay visible when you switch to Comments. Below 1024px it
   falls back to a tab.
