@AGENTS.md

# CineVault

Personal AI-powered media theater app.

## Stack

- **Framework:** Next.js 16 (App Router, Turbopack)
- **Styling:** Tailwind CSS v4 with `@theme inline` design tokens
- **Database:** Turso (SQLite edge) + Drizzle ORM
- **Linter/Formatter:** Biome (tabs, CRLF, double quotes)
- **Fonts:** Space Grotesk (headings), IBM Plex Sans (body)
- **Themes:** "Matinee" (light), "Night Screening" (dark) via next-themes

## API Architecture

- **TMDB** — Discovery, images, title details, cast, recommendations, watch providers
- **MDBList** — Multi-source ratings (IMDb, RT, Metacritic, Letterboxd), user lists, streaming
- **Claude** — AI summaries, mood recommendations, roulette, year review personality
- **Trakt** — OAuth identity, watch history import, token management
- **Torrentio + Real-Debrid** — Streaming availability checks (RD-cached torrents)

All API keys are server-side only (`.env.local`).

## Data Architecture

### Storage
- **Turso (SQLite)** — Cross-device sync: trakt_users, diary_entries, tv_progress, list_snapshots, enrichment_cache
- **localStorage** — Client cache for instant reads: diary, tv-progress, list-snapshots, auth tokens
- **Sync pattern:** Client reads local → pushes/pulls to Turso via API routes → last-write-wins by `updatedAt`

### Identity
- Trakt OAuth as identity (no separate auth system)
- `useAuth` hook uses `useSyncExternalStore` for synchronous localStorage read
- Token refresh happens server-side in `validateSyncRequest` when expired

## Key Patterns

- Server Components fetch data, Client Components handle interactivity
- `params` and `searchParams` are **Promises** in Next.js 16 — always `await` them
- Title URLs: `/title/{type}-{tmdbId}` (e.g., `/title/movie-550`, `/title/tv-1396`)
- TMDB images: use helpers `tmdbPosterUrl()`, `tmdbBackdropUrl()` from `constants.ts`
- Enrichment: TMDB for discovery + images, MDBList for ratings via `enrich.ts`
- Hooks load from localStorage synchronously via `useState(loadFn)` — but use `useEffect` to avoid hydration mismatch
- Sync hooks use refs (`localItemsRef`) to avoid stale closure bugs in push/pull

## Pages & Routes

| Route | Type | Description |
|-------|------|-------------|
| `/` | Server + Client (`HomeContent`) | Hero banner, 12 content rows, RD toggle, watched filtering |
| `/search` | Client | TMDB search with filters (type, genre, year, rating) |
| `/title/[id]` | Server | Title detail: enrichment, cast, ratings, trailer, diary form, similar |
| `/person/[id]` | Server | Actor/crew profile with filmography |
| `/mood` | Client | AI mood-based recommendations + roulette |
| `/watchlist` | Server + Client | MDBList lists with new-item tracking |
| `/calendar` | Server | Upcoming TV episodes (next 2 weeks) |
| `/history` | Client | Watch diary with delete |
| `/stats` | Client | Overview + Patterns tabs |
| `/stats/year/[year]` | Client | Standalone Year in Review (Trakt-style) |
| `/settings` | Server + Client | Integration status, Trakt import, sync, data export |

## API Routes

| Route | Method | Description |
|-------|--------|-------------|
| `/api/ai/recommend` | POST | Claude mood-based recommendations |
| `/api/ai/roulette` | POST | Claude random title pick |
| `/api/ai/summary` | POST | Claude title summary |
| `/api/ai/year-review` | POST | Claude year personality review |
| `/api/search` | GET | TMDB search with filters |
| `/api/recommendations` | GET | TMDB "Because You Watched" (20 per seed) |
| `/api/community-picks` | GET | MDBList curated top lists |
| `/api/trakt/auth-url` | GET | Generate Trakt OAuth URL |
| `/api/trakt/callback` | GET | OAuth redirect handler (derives URI from request) |
| `/api/trakt/history` | POST | Fetch Trakt history (supports `startAt` for incremental) |
| `/api/auth/me` | GET | Validate token + refresh if expired |
| `/api/sync/diary` | POST/GET | Push/pull diary entries |
| `/api/sync/tv-progress` | POST/GET | Push/pull episode progress |
| `/api/sync/list-snapshots` | GET | Pull list snapshots |
| `/api/stats/enrich` | POST | Enrich diary entries with TMDB details + cache in Turso |
| `/api/rd/check` | POST | Check RD availability via Torrentio |
| `/api/integrations/check` | GET | Health check all external services |

## Hooks

| Hook | Purpose |
|------|---------|
| `use-auth` | Trakt OAuth token via `useSyncExternalStore` (synchronous) |
| `use-diary` | Watch diary CRUD + Turso sync + soft deletes |
| `use-tv-progress` | Episode tracking + sync + StorageEvent listener |
| `use-list-tracking` | MDBList snapshot comparison for new items |
| `use-sync` | Generic push/pull orchestrator (uses refs for stale closure safety) |
| `use-rd-availability` | RD availability checking with cancellation guard |
| `use-horizontal-scroll` | Carousel scroll position |
| `use-debounce` | Debounced state |
| `rd-context` | React context for RD availability across homepage |
| `tv-progress-import` | Utility: Trakt episodes → localStorage + StorageEvent |

## Homepage Features

- **Hero banner** — stable random from top 5 trending (5-min seed, not per-request)
- **RD toggle** — "Streamable" filter shows only RD-cached titles
- **Watched filtering** — all rows filter out diary entries (min 3 items threshold)
- **Because You Watched** — 3 diverse seeds (movie/TV mix, hourly rotation), module-level cache
- **Community Picks** — MDBList curated lists
- **Poster badges** — score (bottom-left), RD zap (top-left), watched check/TV progress (bottom-right), media type (top-right)
- **Trakt auto-sync** — background sync on app load (15-min minimum interval, incremental via `start_at`)

## Known Limitations

- Enrichment cache only enriches top 50 diary entries per stats load
- DiaryEntry has no `backdropPath` — Year Review uses gradient hero instead
- RD availability depends on Torrentio uptime
- Service worker is network-first for JS (no offline JS caching) to prevent stale chunk errors

## Scripts

```bash
npm run dev          # Start dev server
npm run build        # Production build
npm run check        # Biome lint + format check
npm run check:fix    # Biome auto-fix
npm run typecheck    # TypeScript check
npm run db:push      # Push schema to Turso
npm run db:generate  # Generate Drizzle migrations
```

## Skills & Agents Strategy

### Auto-Invoking Skills

1. **`ui-ux-designer`** — BEFORE any UI changes. User explicitly rejects generic "AI slop" designs. Research real-world examples (Trakt, Spotify Wrapped, Letterboxd) before designing. Cinematic feel over dashboard feel.
2. **`qa-testing`** — After feature completion
3. **`debugger`** — Bug fixing and troubleshooting
4. **`ai-guardrails-audit`** — AI safety, cost, compliance
5. **`/simplify`** — Code review and cleanup

### Workflow Pattern

1. ui-ux-designer → research + design critique (if UI changes)
2. Implement code
3. `npm run typecheck && npm run check && npm run build`
4. /simplify → code review
5. /commit
