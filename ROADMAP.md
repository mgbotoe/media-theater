# CineVault Roadmap

## Priority 1 — High Impact

### ~~Title Logos on Hero Banners~~ ✅ DONE
- **API**: TMDB `/movie/{id}/images` + `/tv/{id}/images`
- **Implemented**: Homepage hero + title detail page. Falls back to plain text when no logo available.

### ~~TV Watch Progress + Next Episode~~ ✅ DONE
- **Implemented**: Trakt progress bar on title pages (overall + per-season + next episode). "X left" badges on poster cards. Batch API endpoint with concurrency limit. TMDB→Trakt ID mapping table in Turso. Module-level caches. Background auto-sync populates progress on app load.

### ~~Franchise / Collection Browsing~~ ✅ DONE
- **API**: TMDB `/collection/{id}`
- **Implemented**: Collection row on title pages showing all franchise films sorted by release date.

### ~~Stats & Year in Review Cinematic Redesign~~ ✅ DONE
- **Implemented**: Full visual elevation — enrichment pipeline (directors, countries, MDBList ratings), file splits (574+678→20+ components under 200 lines), 5 new sections (directors, rating distribution, hidden gems, movie/TV split, decades), AI narrative V2 (structured prompt, hardcoded archetypes, anti-slop guardrails), animated bars, act dividers, section-specific accent colors, sessionStorage caching.

### ~~AI Guardrails & Optimization~~ ✅ DONE
- **Implemented**: Per-IP rate limiting (10/min), AI summary caching (7-day TTL in Turso), AI year review caching (24h TTL with content hash invalidation), structured AI prompts with anti-slop guardrails.

## Priority 2 — Medium Impact

### ~~Box Office Row on Homepage~~ ✅ DONE
- **API**: Trakt `/movies/box-office`
- **Implemented**: "Box Office This Week" row on homepage with top 10 US box office.

### Personalized Calendar (Rebuild)
- **API**: Trakt `/calendars/my/shows`
- **What**: Rebuild the calendar page showing upcoming episodes only for shows the user watches.
- **Where**: New `/calendar` page.
- **Effort**: High — page was deleted, needs full rebuild. Best as a standalone session.
- **Requires**: Active Trakt connection.

### Two-Way Trakt Sync (History + Ratings)
- **API**: Trakt `POST /sync/history`, `POST /sync/ratings`, `GET /users/me/ratings/{type}`
- **What**: Full bidirectional sync — diary entries push to Trakt, Trakt ratings pull into CineVault.
- **History push**: Server-side in `/api/sync/diary` POST route. After Turso write, fire-and-forget push to Trakt `/sync/history` for entries with `source='cinevault'`. Retry unsynced entries via `TraktAutoSync` 15-min cycle.
- **Rating push**: Map emoji → 1-10 (🤩=10, 😍=8, 😊=7, 😐=5, 😴=3, 😤=2). Push via `/sync/ratings`.
- **Rating pull**: During auto-sync, pull `GET /users/me/ratings/movies` + `/shows`. Map 1-10 back to emoji (9-10→🤩, 8→😍, 6-7→😊, 5→😐, 3-4→😴, 1-2→😤). Only fill empty ratings — CineVault rating wins if already set.
- **Schema**: Add `source` column (`'cinevault'`|`'trakt'`) + `traktSyncedAt` (nullable) to `diary_entries`. Entries imported from Trakt tagged `source='trakt'` → never pushed back.
- **No removal sync**: Deleting from CineVault does NOT delete from Trakt (too destructive). Can add later as explicit opt-in.
- **Effort**: Medium.

### Two-Way Simkl Sync
- **API**: Simkl `POST /sync/history`, `POST /sync/ratings`, `GET /sync/all-items/{type}`
- **What**: Same bidirectional sync as Trakt but for Simkl. Push CineVault watches/ratings to Simkl, pull Simkl ratings back.
- **Auth**: Simkl OAuth2 (similar flow to Trakt). New `simkl_users` table in Turso.
- **IDs**: Simkl accepts TMDB IDs natively — no ID mapping needed (simpler than Trakt).
- **Schema**: Extend `source` column to include `'simkl'`. Add `simklSyncedAt` column to `diary_entries`.
- **Shared pattern**: Same outbox/retry pattern as Trakt — fire-and-forget push in diary route, retry via auto-sync cycle.
- **Rating mapping**: Simkl uses 1-10 scale — same emoji mapping as Trakt.
- **Effort**: Medium — mostly mirrors Trakt sync with different API endpoints. OAuth flow + new API routes + settings UI.
- **Requires**: Simkl API key (free for personal use).

### ~~Continue Watching + Pick Back Up Rows~~ ✅ DONE
- **Implemented**: Two homepage rows based on Trakt watched progress data:
  - "Continue Watching" — wide 16:9 backdrop cards for shows watched in last 30 days (runtime, remaining count, total time left)
  - "Pick Back Up" — poster cards for dormant shows (30+ days) with gold "NEW SEASON" badge for returning series
- **Where**: Homepage, immediately after hero banner.
- **Data**: Trakt progress API + TMDB show metadata (title, backdrop, poster, runtime, status).

### Homepage Seasonal Picks Row
- **What**: Rotating seasonal content — holiday movies in December, horror in October, summer blockbusters in June.
- **Where**: Homepage, as a themed row that changes monthly.
- **Effort**: Low-Medium — curated TMDB discover queries per month/season.

### Weather-Aware Recommendations
- **What**: "It's rainy and 45°F — here's some cozy watches." Browser geolocation + weather API → feeds into homepage + watchlist AI prompts.
- **Effort**: Medium — new API integration (OpenWeatherMap), geolocation permission UX, privacy considerations.
- **Feeds into**: Watchlist AI sections + homepage mood suggestions.

### Functional Watchlist Button (Hero + Featured Pick)
- **What**: Hero and featured pick "Watchlist" buttons currently just link to title page. Should add to MDBList watchlist via API.
- **API**: MDBList list management endpoints.
- **Effort**: Medium — need to pick which list to add to, handle success/error feedback.

## Priority 3 — Nice to Have

### TMDB Videos as Primary Trailer Source
- **API**: TMDB `/movie/{id}/videos` + `/tv/{id}/videos`
- **What**: Replace MDBList as trailer source. TMDB has multiple videos per title.
- **Effort**: Low.

### ~~Rewatch Count from Diary~~ ✅ DONE
- **Implemented**: "Watched 3x" badge on diary form when multiple watches exist.

### Stats Calendar Heatmap
- **What**: GitHub-contribution style daily activity grid on YIR page, replacing or supplementing monthly bar chart.
- **Effort**: Medium — pure CSS grid, data already available from diary entries.

### Stats Bar Chart Hover States
- **What**: Add hover interaction to genres, decades, and rating distribution bar charts (like the 24h activity chart already has).
- **Effort**: Low — pattern already exists in stats-patterns.tsx.

### Stats Taste Profile Radar
- **What**: Pentagon/radar chart showing viewing personality axes (critic score, obscurity, diversity, commitment, recency).
- **Effort**: Medium — SVG radar chart component, data derivable from enrichment.

### MDBList Aggregate Scores on Homepage Cards
- **What**: Replace TMDB vote_average with MDBList multi-source aggregate scores on homepage cards.
- **Effort**: Medium — requires per-title enrichment API calls at page load. Currently only title detail page has MDBList data.

### AI Hook on Featured Pick
- **What**: One-liner AI-generated pitch on the Editor's Pick: "If you loved Inception, this is your next obsession."
- **Effort**: Low-Medium — new AI call during page render, cache result.

### Genre Quick-Scroll Pill Bar
- **What**: Small genre pill bar on homepage that auto-scrolls to the matching genre section.
- **Effort**: Low — anchor links + scroll behavior.

### "New This Week" Row
- **What**: Titles released in the last 7 days specifically (not just "now playing").
- **Effort**: Low — TMDB discover with date range filter.

### Score Tooltips
- **What**: Hover a score badge to see IMDb/RT/Metacritic breakdown inline.
- **Effort**: Low — tooltip component + existing rating data.

### Search Animated Placeholder
- **What**: Search input placeholder text cycles through suggestions ("Search for 'Inception'...", "Search for 'Breaking Bad'...").
- **Effort**: Very low — CSS animation or interval.

## Production Readiness — Full Product Gaps

### Testing Infrastructure (Incremental)
- **Phase 1**: Install Vitest + config. Test pure utility functions (rating mappers, URL builders, date helpers, enrichment logic).
- **Phase 2**: API route integration tests. Mock external APIs (TMDB, MDBList, Trakt, Claude), test all 28 routes for success/error/validation.
- **Phase 3**: Hook tests. Auth token refresh + lockout recovery, diary sync (push/pull/conflict), TV progress sync, RD availability.
- **Phase 4**: Component tests. Key UI components render with loading/empty/error states.
- **Phase 5**: E2E with Playwright. Critical user flows — homepage load, search + filters, title detail, auth flow.
- **Effort**: Each phase is one session. No phase depends on completing all prior phases (but order is recommended).

### Error Boundaries & User-Facing Error States
- **What**: Add React error boundaries at component level (not just global `error.tsx`). Replace silent failures with actionable error messages.
- **Gaps**: Stats page shows infinite spinner on enrichment failure. Watchlist silently falls back. Search has no "no results" message. Mood page minimal error UI.
- **Effort**: Medium — systematic audit of all data-fetching components.

### Observability & Monitoring
- **What**: Add error tracking (Sentry or similar), structured request logging, and health monitoring for production.
- **Why**: Currently only `console.error` — no visibility into production failures.
- **Effort**: Medium — Sentry SDK + Next.js integration, instrument API routes.

### Security Hardening
- **CSP headers**: Add Content-Security-Policy via Next.js middleware.
- **Rate limiting on public routes**: Currently only AI routes (10/min). Search, recommendations, sync routes unprotected.
- **CORS configuration**: Explicit CORS middleware for API routes.
- **Effort**: Medium.

### Light Theme Completion
- **Status**: CSS tokens exist but most components hardcode dark rgba values.
- **Fix**: Replace hardcoded rgba with CSS variable references across all components.
- **Effort**: Medium — systematic find/replace. (Moved from Tech Debt for visibility.)

## Technical Debt

### ~~localStorage → Turso Migration for Large Data~~ ✅ DONE
- **Fix**: All data reads from Turso via React contexts. localStorage only holds auth token.

### Button Component Variant Extension
- **What**: Settings pages use inline button styles (teal accent, ghost-danger) that duplicate across files. `Button` component needs new variants.
- **Effort**: Low.

### Old PosterCard/PosterRow Cleanup
- **What**: `PosterCard`, `PosterRow`, `FilteredPosterRow` still exist but are no longer used by rebuilt pages. Only referenced by legacy code paths.
- **Fix**: Audit usage, delete if truly unused, or mark as deprecated.
- **Effort**: Low.

### ~~AI Year Review Caching~~ ✅ DONE
- **Implemented**: Cached in Turso `aiCache` table with 24h TTL and content hash invalidation. AI summary also cached (7-day TTL).

### Diary Sync Flooding ✅ DONE
- **Problem**: 6+ independent `useDiary()` instances each triggered `/api/sync/diary` on homepage load.
- **Fix**: DiaryProvider context wraps the app — single shared instance.

## Known Limitations — Fixed

### ~~Stats Enrichment Cap (50 entries)~~ ✅ DONE
- **Fix**: Batches all unique titles (200 per request). No artificial cap.

### ~~Diary Entries Missing Backdrop Paths~~ ✅ DONE
- **Fix**: `backdropPath` column added to enrichment cache. Auto-migration via ALTER TABLE.

### "Coming Up This Week" → Personalized Calendar (Phased)
- **Source**: UI redesign decisions
- **Phase 1**: Homepage row using Trakt `/calendars/my/shows`. Low-medium effort.
- **Phase 2**: Full `/calendar` page rebuild. High effort, standalone session.

## Parked Ideas (Low Priority)

| Idea | API | Notes |
|------|-----|-------|
| Trakt personalized recommendations | `/recommendations/movies`, `/recommendations/shows` | Alternative to TMDB recs, worth testing quality |
| Trakt user stats | `/users/{id}/stats` | Total hours watched, top genres — could enrich stats page |
| Most anticipated movies/TV | Trakt `/movies/anticipated`, `/shows/anticipated` | New homepage row |
| Smart sync invalidation | Trakt `/sync/last-activities` | Check what changed before doing full sync |
| RD link generation | Real-Debrid `/unrestrict/link` | Actual streaming from CineVault (legal gray area in UI) |
| RD magnet adding | Real-Debrid `/torrents/addMagnet` | One-click "Add to RD" from Torrentio results |
| MDBList batch enrichment | MDBList `POST /{provider}/{type}` | Fewer API calls for stats enrichment |
| MDBList list changes | MDBList `/lists/{id}/changes` | More efficient than snapshot diffing |
| Person gallery | TMDB `/person/{id}/images` | Multiple profile photos |
| Age ratings on cards | TMDB `/movie/{id}/release_dates`, `/tv/{id}/content_ratings` | PG/R/TV-MA badges |
| Keywords for AI recs | TMDB `/movie/{id}/keywords` | Refine mood-based recommendations |
| RD transcoded streaming | Real-Debrid `/streaming/transcode/{id}` | HLS/DASH streams for in-app playback |

## Cleanup

- **Dead exports in `mdblist.ts`**: `getMediaByImdbId()` and `searchTitles()` are exported but never called. Either wire them into a feature or remove them.

## Completed (This Session)

- [x] Trakt full history sync (every watch event, not just unique titles)
- [x] 2-hour scrobble dedup window
- [x] Delta sync + chunked push for 11k+ entries
- [x] Batched DB inserts (100 concurrent)
- [x] Sync status UI with local/cloud verification
- [x] Universal RatingPills component (IMDb/RT/MC with brand colors + icons)
- [x] Homepage hero: multi-source ratings, runtime, RD badge
- [x] Title page: director/creator, budget/revenue, collection info, TV status, season/episode counts
- [x] Title page: all seasons in episode tracker (removed 3-season limit)
- [x] Title page: RD in Where to Watch section
- [x] Title page: trailer moved to modal
- [x] Title page: removed ScoreRing, unified rating pills
- [x] Title page: empty state for Where to Watch
- [x] Person page: character names, crew credits, IMDb link
- [x] Person page: career stats, age, aliases
- [x] Person page: filterable filmography (type/credit/sort)
- [x] Person page: "You've watched X of Y" with per-card checkmarks
- [x] Person page: fixed info column alignment
- [x] Homepage: spotlight grid 7 tiles (1 big + 6 small)
- [x] Homepage: mood pills centered + wrapping
- [x] Homepage: shimmer skeleton loading on poster cards
- [x] Homepage: recently watched deduplication + poster fetch
- [x] Homepage: recommendations seeded from recent watches (30 days)
- [x] Homepage: merged TMDB recommendations + similar
- [x] Watchlist: MDBList multi-source ratings on cards
- [x] Diary form: "Watch Again" button for rewatches
- [x] Cinematic UI overhaul: homepage, title detail, search, mood, watchlist, person, settings
- [x] RD availability fix (loosened Torrentio check, badge guard, cache bust)
- [x] Design system: glow tokens, shimmer skeletons, glass utilities, fixed nav
- [x] AI-curated watchlist (time/season-aware, cached, reorganize button)
- [x] Mobile responsive (hero, cards, 3D tilt disabled on touch)
- [x] Scroll entrance animations (AnimateIn component)
- [x] Watched filtering on ALL homepage rows + hero + recommendations (movies hidden if watched, TV hidden only if fully completed via Trakt progress)
- [x] DiaryProvider context (single shared instance, fixed sync flooding)
- [x] Stats enrichment: removed 50/500 caps, backdrop paths, stable deps
- [x] RD privacy: removed username from settings, shows days remaining
- [x] Community picks: movie/TV interleave, diverse sampling
- [x] Route cleanup: deleted /history, /calendar
