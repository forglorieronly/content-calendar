# Content Calendar

A shared calendar for planning Instagram and LinkedIn posts — schedule by day, draft captions, upload media, preview how a post will look on each platform, and leave threaded comments during review. Status moves through `draft → in_review → approved → published`.

Built with React 19 + TypeScript + Vite + Tailwind, backed by Supabase (Postgres + Storage).

## Setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Create a Supabase project** at [supabase.com](https://supabase.com) (free tier is fine).

3. **Run the schema**: open your project's SQL Editor and run the contents of [`supabase-schema.sql`](./supabase-schema.sql). This creates the `posts`, `post_media`, and `comments` tables, the `post-media` storage bucket, and the access policies the app needs.

4. **Configure environment variables**: copy `.env.example` to `.env` and fill in your project's URL and anon key (Supabase dashboard → Settings → API):

   ```bash
   cp .env.example .env
   ```

   ```
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```

   **Deploying (e.g. Vercel)**: these same two variables need to be set in your host's project settings (not just locally) — Vite bakes them in at build time. Without them, the app shows a "Supabase isn't configured" screen instead of a blank page.

5. **Run it**

   ```bash
   npm run dev
   ```

## Notes

- There's no login — the app is meant for a small, trusted team sharing a link. Row Level Security is enabled but with an open policy (see `supabase-schema.sql`), since there's no user identity to check against yet.
- Comment authorship is just a name typed into the browser (stored in `localStorage`), not a real account.

## Scripts

- `npm run dev` — start the dev server
- `npm run build` — type-check and build for production
- `npm run lint` — run ESLint
- `npm run preview` — preview the production build locally
