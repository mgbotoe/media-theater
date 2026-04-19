# Public share setup

The `/share/*` URL tree lets anyone view your CineVault without logging in,
read-only, **always reflecting your current Turso data** (no manual export).

## Two URL contexts

- **Share link (public):** `yourdomain.com/share/stats`,
  `/share/stats/year/2025`, `/share/title/[id]`, `/share` (home). Always
  demo mode. Read-only. Banner at top with Exit button.
- **Your in-house use:** `yourdomain.com/stats`, `/` (home), etc. Normal
  auth. Your real Trakt session. Writes work.

Both URLs serve the same pages via a Next.js rewrite — the `/share` prefix
just flips demo mode on.

## One-time setup

Set `PUBLIC_USER_ID` in both `.env.local` (dev) and Vercel env (prod) to
your `trakt_users.id`. That's the Turso integer id of your row — you can
get it with:

```bash
# On your dev machine while dev server is running
curl -s http://localhost:3000/api/auth/me -H "Authorization: Bearer $(node -e 'process.stdout.write(JSON.parse(require("fs").readFileSync(process.env.LOCALAPPDATA+"/Google/Chrome/User Data/Default/Local Storage/..." )).access_token)')"
```

Simpler: open your logged-in CineVault, DevTools → Application → Local
Storage → `cinevault-trakt-user` → copy the `id` integer → paste into
`.env.local`:

```ini
PUBLIC_USER_ID=12345
```

Then redeploy. That's it — `/share/*` now serves your live Turso data.

## How it works

1. Viewer hits `/share/stats`. Next rewrite serves `/stats` page content.
2. Client-side `isDemoMode()` sees `/share` prefix → sets sessionStorage,
   reports demo on. `useAuth` returns a synthetic "madina" logged-in state
   with a placeholder token.
3. Data hooks (diary, tv-progress, list-snapshots) fetch as normal, sending
   the placeholder token in `Authorization`.
4. Server endpoints call `validateSyncRequest` — fails (bad token) — falls
   through to `validatePublicRead` which returns `PUBLIC_USER_ID` as the
   userId. Turso query runs with that id. Live data returned.
5. Page renders with your current data. Banner at top: "Shared view ·
   Madina's CineVault · read-only." Exit button bounces to `/`.

No snapshot JSON, no cron job, no manual refresh. Every share-link hit
reads your current Turso state.

## What's NOT exposed

- OAuth tokens (validatePublicRead never returns accessToken)
- Write endpoints (POST/DELETE require a real Bearer token)
- `/settings` — still auth-gated by design (your local Trakt config)
