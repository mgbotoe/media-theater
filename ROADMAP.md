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

### ~~Personalized Calendar~~ ✅ DONE
- **Implemented**: Full `/calendar` page with Trakt-powered upcoming episodes. Day-grouped timeline, mark-as-watched from calendar, countdown chips, show filter, date range toggle (week/2weeks/month), day pill navigation, dismissed show filtering, Turso cache (1hr TTL). Added to desktop + mobile nav.

### ~~Two-Way Trakt Sync (Ratings Push)~~ ✅ DONE
- **Implemented**: History push, rating pull, and rating push all working. Push via `trakt-push/route.ts`, pull via `trakt-ratings/route.ts`.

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

### ~~Homepage Seasonal Picks Row~~ ✅ DONE
- **Implemented**: Seasonal themed row via `seasonal-picks.ts` config. 7 months with genuine seasonal ties (awards season, Valentine's, summer blockbusters, Halloween, holidays). Row hidden for months without a connection.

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


## Production Readiness — Full Product Gaps

### ~~Testing Infrastructure (Incremental)~~ ✅ DONE
- **Implemented**: 196 unit/integration tests (Vitest) + 22 E2E tests (Playwright). Covers utilities, API routes (search, recommendations, AI, auth, poster, community-picks), hook logic (diary, TV progress, auth snapshot, db/auth validation + lockout recovery), 5 UI components (RatingPills, RdToggle, SectionHeader, StreamingBadges, PosterFallback), and E2E flows (homepage, search, navigation, responsive design).

### ~~Light Theme~~ ✅ DONE
- **Implemented**: Full "Matinee" light theme with CSS variables in globals.css. Theme toggle via next-themes. All components use `var(--*)` tokens — no hardcoded dark values.

### ~~Error Boundaries & User-Facing Error States~~ ✅ DONE
- **Implemented**: All pages covered — global `error.tsx`, title detail, stats, and mood error boundaries. Search "no results" and watchlist error states.

### ~~Observability & Monitoring~~ ✅ DONE
- **Implemented**: Structured logger (`src/lib/logger.ts`) with JSON output, levels (info/warn/error), route/method/duration/IP metadata, and `withLogging` wrapper for API routes. Health check already exists at `/api/integrations/check`.

### ~~Security Hardening~~ ✅ DONE
- **Implemented**: Next.js 16 proxy (`src/proxy.ts`) with CSP headers (TMDB images, YouTube embeds, API domains), X-Frame-Options DENY, X-Content-Type-Options nosniff, Referrer-Policy, Permissions-Policy. General API rate limiting (60/min per IP, separate from AI 10/min). Same-origin CORS with preflight handling.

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

## ~~Cleanup~~ ✅ DONE

- ~~**Dead export in `mdblist.ts`**: `searchTitles()` removed.~~

## Known Limitations — Fixed

### ~~Stats Enrichment Cap (50 entries)~~ ✅ DONE
- **Fix**: Batches all unique titles (200 per request). No artificial cap.

### ~~Diary Entries Missing Backdrop Paths~~ ✅ DONE
- **Fix**: `backdropPath` column added to enrichment cache. Auto-migration via ALTER TABLE.

### ~~"Coming Up This Week" → Personalized Calendar~~ ✅ DONE
- **Implemented**: Full `/calendar` page with Trakt-powered upcoming episodes. See Priority 2 entry.

## Future Ideas

| Idea | API | Effort | Notes |
|------|-----|--------|-------|
| Most anticipated movies/TV | Trakt `/movies/anticipated`, `/shows/anticipated` | Low | New homepage row — trending titles people are waiting for |
| ~~Smart sync invalidation~~ | ~~Trakt `/sync/last-activities`~~ | ~~Done~~ | ~~Checks Trakt for new activity before running full sync — skips if nothing changed~~ |
| ~~Age ratings on cards~~ | ~~TMDB release_dates / content_ratings~~ | ~~Done~~ | ~~Certification badge (PG-13, R, TV-MA) on cards + title detail. TMDB append_to_response at zero extra API cost~~ |
| ~~Trakt user stats~~ | ~~Trakt `/users/me/stats`~~ | ~~Done~~ | ~~Global Trakt stats card on stats page (movies/shows/episodes watched, minutes, ratings, collected)~~ |
| Trakt personalized recs | Trakt `/recommendations/movies`, `/recommendations/shows` | Low | Alternative to TMDB recs — worth A/B testing quality |
| Simkl two-way sync | Simkl API | Medium | Mirrors Trakt sync for Simkl users (see Priority 2 spec above) |
| Score tooltips | Existing data | Low | Hover score badge to see IMDb/RT/MC breakdown inline |
