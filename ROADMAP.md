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

### Two-Way Trakt Sync (Ratings Push)
- **Status**: History push ✅ and rating pull ✅ are done. Rating PUSH to Trakt is the remaining piece.
- **What**: Push CineVault emoji ratings to Trakt as 1-10 scores via `POST /sync/ratings`.
- **Mapping**: 🤩=10, 😍=8, 😊=7, 😐=5, 😴=3, 😤=2.
- **Trigger**: Fire-and-forget in diary POST route (same pattern as history push). Retry via `/api/sync/trakt-push`.
- **Effort**: Low-Medium — infrastructure exists, just need to wire push logic.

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

### Functional Watchlist Button (Hero + Featured Pick)
- **What**: Hero and featured pick "Watchlist" buttons currently just link to title page. Should add to MDBList watchlist via API.
- **API**: MDBList list management endpoints.
- **Effort**: Medium — need to pick which list to add to, handle success/error feedback.

## Priority 3 — Nice to Have

### ~~Rewatch Count from Diary~~ ✅ DONE
- **Implemented**: "Watched 3x" badge on diary form when multiple watches exist.

### ~~TMDB Videos as Primary Trailer Source~~ ✅ DONE
- **Implemented**: `pickTrailerUrl()` in enrich.ts prioritizes TMDB official trailers → teasers → any video. MDBList trailer is fallback only.

### ~~Search Animated Placeholder~~ ✅ DONE
- **Implemented**: 8-title rotation every 3 seconds in search-client.tsx.

### ~~Stats Calendar Heatmap~~ ✅ DONE
- **Implemented**: 52-week daily activity grid with 4 intensity levels, accent-colored cells, hover detail (date + count), and legend. Placed in Act 4 after Patterns.

### ~~Stats Bar Chart Hover States~~ ✅ DONE
- **Implemented**: Rating distribution and decades bars show percentage + count inline on hover, with brightness and scaleY effects. Follows same pattern as existing hourly activity chart.

### ~~Stats Taste Profile Radar~~ ✅ DONE
- **Implemented**: SVG pentagon chart with 5 axes — Explorer (genre diversity), Critic (rating harshness), Deep Cut (obscure taste), Marathon (TV commitment), Time Traveler (pre-2010 preference). Animated on scroll with personality one-liner. Placed in Act 2.

### MDBList Aggregate Scores on Homepage Cards
- **What**: Replace TMDB vote_average with MDBList multi-source aggregate scores on homepage cards.
- **Effort**: Medium — requires per-title enrichment API calls at page load. Currently only title detail page has MDBList data.

### AI Hook on Featured Pick
- **What**: One-liner AI-generated pitch on the Editor's Pick: "If you loved Inception, this is your next obsession."
- **Effort**: Low-Medium — new AI call during page render, cache result.

### Genre Quick-Scroll Pill Bar
- **What**: Small genre pill bar on homepage that auto-scrolls to the matching genre section.
- **Effort**: Low — anchor links + scroll behavior.

### Score Tooltips
- **What**: Hover a score badge to see IMDb/RT/Metacritic breakdown inline.
- **Effort**: Low — tooltip component + existing rating data.

## Production Readiness — Full Product Gaps

### ~~Testing Infrastructure (Incremental)~~ ✅ DONE
- **Implemented**: 196 unit/integration tests (Vitest) + 22 E2E tests (Playwright). Covers utilities, API routes (search, recommendations, AI, auth, poster, community-picks), hook logic (diary, TV progress, auth snapshot, db/auth validation + lockout recovery), 5 UI components (RatingPills, RdToggle, SectionHeader, StreamingBadges, PosterFallback), and E2E flows (homepage, search, navigation, responsive design).

### ~~Light Theme~~ ✅ DONE
- **Implemented**: Full "Matinee" light theme with CSS variables in globals.css. Theme toggle via next-themes. All components use `var(--*)` tokens — no hardcoded dark values.

### Error Boundaries & User-Facing Error States
- **What**: Add error states for remaining data-fetching components.
- **Already done**: Search "no results" message ✅, Watchlist "Couldn't load lists" with API key guidance ✅, global `error.tsx` ✅, title detail `error.tsx` ✅.
- **Remaining gaps**: Stats page infinite spinner on enrichment failure. Mood page limited error UI for recommendation failures.
- **Effort**: Low — only 2 pages need work.

### Observability & Monitoring
- **What**: Add error tracking (Sentry or similar), structured request logging, and health monitoring for production.
- **Why**: Currently only `console.error` — no visibility into production failures.
- **Effort**: Medium — Sentry SDK + Next.js integration, instrument API routes.

### Security Hardening
- **CSP headers**: Add Content-Security-Policy via Next.js middleware.
- **Rate limiting on public routes**: Currently only AI routes (10/min). Search, recommendations, sync routes unprotected.
- **CORS configuration**: Explicit CORS middleware for API routes.
- **Effort**: Medium.

## Technical Debt

### ~~localStorage → Turso Migration for Large Data~~ ✅ DONE
- **Fix**: All data reads from Turso via React contexts. localStorage only holds auth token.

### ~~Button Component Variant Extension~~ ✅ DONE
- **Implemented**: 7 variants (primary, secondary, ghost, teal, purple, ghost-danger, outline) + 3 sizes. Used throughout settings and all pages.

### ~~Old PosterCard/PosterRow Cleanup~~ ✅ DONE
- **Fix**: Components no longer exist in codebase. All poster rendering uses GridCard, SpotlightCard, HomeCardRow.

### ~~AI Year Review Caching~~ ✅ DONE
- **Implemented**: Cached in Turso `aiCache` table with 24h TTL and content hash invalidation. AI summary also cached (7-day TTL).

### ~~Diary Sync Flooding~~ ✅ DONE
- **Problem**: 6+ independent `useDiary()` instances each triggered `/api/sync/diary` on homepage load.
- **Fix**: DiaryProvider context wraps the app — single shared instance.

## Cleanup

- **Dead export in `mdblist.ts`**: `searchTitles()` is exported but never called. `getMediaByImdbId()` is used by `/api/tmdb/resolve-ids` as IMDB fallback.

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
| Weather-aware recommendations | OpenWeatherMap + geolocation | "It's rainy — cozy watches." Fun but gimmicky, privacy concerns |
