# CineVault Roadmap

## Priority 1 — High Impact

### ~~Title Logos on Hero Banners~~ ✅ DONE
- **API**: TMDB `/movie/{id}/images` + `/tv/{id}/images`
- **Implemented**: Homepage hero + title detail page. Falls back to plain text when no logo available.

### TV Watch Progress + Next Episode
- **API**: Trakt `/shows/{id}/watched-progress` + `/shows/{id}/next-episode`
- **What**: "5 episodes left — next: S3E04" badge on TV poster cards. Progress bar overlay. Combine progress count with next-episode info for a complete "Up Next" experience.
- **Where**: Title detail page first, then homepage cards for in-progress shows only.
- **Effort**: Medium — per-show API calls need batching. Start with title page, expand to homepage for recently watched TV.
- **Note**: Only call for shows the user is actively watching (check diary for recent TV entries).

### ~~Franchise / Collection Browsing~~ ✅ DONE
- **API**: TMDB `/collection/{id}`
- **Implemented**: Collection row on title pages showing all franchise films sorted by release date.

## Priority 2 — Medium Impact

### Box Office Row on Homepage
- **API**: Trakt `/movies/box-office`
- **What**: Current US box office top 10 as a homepage row. Changes weekly.
- **Where**: Homepage, between existing rows.
- **Effort**: Low — single API call, map to MediaCard, render with HomeCardRow.

### Personalized Calendar (Rebuild)
- **API**: Trakt `/calendars/my/shows`
- **What**: Rebuild the calendar page showing upcoming episodes only for shows the user watches. Much more relevant than generic "what's airing."
- **Where**: New `/calendar` page.
- **Effort**: High — page was deleted, needs full rebuild. Best as a standalone session.
- **Requires**: Active Trakt connection.

### Two-Way Rating Sync with Trakt
- **API**: Trakt `/sync/ratings` (GET + POST)
- **What**: Push CineVault emoji ratings to Trakt, pull Trakt ratings into CineVault.
- **Complexity**: Emoji-to-number mapping (e.g., fire=9, meh=5). Conflict resolution (last-write-wins by timestamp?).
- **Effort**: Medium — mapping logic + bidirectional sync + edge cases.

### Continue Watching Row
- **API**: Trakt `/sync/playback`
- **What**: Shows with paused playback positions. "Continue Watching" row showing where you left off (e.g., "Breaking Bad — S2E05, 34min in").
- **Where**: Homepage, near top (high-intent row).
- **Effort**: Medium — need to map Trakt playback items to TMDB for posters/metadata. Progress bar overlay on cards.
- **Requires**: Active Trakt connection + scrobble-capable player (or manual checkin).
- **Note**: Value depends on whether user scrobbles from a player that reports to Trakt. Without scrobble data, this row would be empty.

### Two-Way History Sync (Push to Trakt)
- **API**: Trakt `POST /sync/history`
- **What**: Push diary entries logged in CineVault back to Trakt. Currently one-way (Trakt → CineVault only). Users who log watches in CineVault lose them on Trakt.
- **Where**: Settings page sync section, or automatic on diary entry creation.
- **Effort**: Medium — need to map CineVault diary entries to Trakt's expected format (TMDB IDs, timestamps). Dedup against existing Trakt history.

## Priority 3 — Nice to Have

### TMDB Videos as Primary Trailer Source
- **API**: TMDB `/movie/{id}/videos` + `/tv/{id}/videos`
- **What**: Replace MDBList as trailer source. TMDB has multiple videos per title (trailers, teasers, featurettes).
- **Where**: Title detail page trailer modal.
- **Effort**: Low — swap trailer URL source in `enrichTitle()`. Could offer video selector.
- **Decision**: Only worth doing if MDBList trailers are frequently missing.

### ~~Rewatch Count from Diary~~ ✅ DONE
- **Implemented**: "Watched 3x" badge on diary form when multiple watches exist.

## Known Limitations to Address

### Stats Enrichment Cap (50 entries) ✅ DONE
- **Source**: CLAUDE.md Known Limitations
- **Problem**: `/api/stats/enrich` only enriches top 50 diary entries per load. With 11k entries, stats are based on a tiny sample.
- **Fix**: Batch enrich in background (paginate through all entries), cache results in Turso. Or use MDBList batch endpoint (`POST /{provider}/{type}` — see Parked Ideas).
- **Effort**: Medium.

### Diary Entries Missing Backdrop Paths ✅ DONE
- **Source**: CLAUDE.md Known Limitations
- **Problem**: `DiaryEntry` has no `backdropPath`. Year Review uses gradient hero instead of actual backdrops.
- **Fix**: Enrich diary entries with backdrop path during Trakt import or lazily via `/api/poster` (extend to return backdrop too).
- **Effort**: Low.

### "Coming Up This Week" → Personalized Calendar (Phased)
- **Source**: UI redesign decisions (memory)
- **Problem**: Calendar page was deleted during nav restructure. "Coming Up This Week" row was planned for homepage but not implemented.
- **Phase 1**: Homepage row using Trakt `/calendars/my/shows` (personalized) or TMDB `/tv/on_the_air` (generic fallback). Low-medium effort.
- **Phase 2**: Full `/calendar` page rebuild (Priority 2 "Personalized Calendar" item). High effort, standalone session.
- **Note**: Phase 1 feeds into Phase 2 — the API call and data mapping are reusable.

## Parked Ideas (Low Priority)

| Idea | API | Notes |
|------|-----|-------|
| Trakt personalized recommendations | `/recommendations/movies`, `/recommendations/shows` | Alternative to TMDB recs, worth testing quality |
| Trakt user stats | `/users/{id}/stats` | Total hours watched, top genres — could enrich stats page |
| Most anticipated movies/TV | Trakt `/movies/anticipated`, `/shows/anticipated` | New homepage row |
| Smart sync invalidation | Trakt `/sync/last-activities` | Check what changed before doing full sync |
| RD link generation | Real-Debrid `/unrestrict/link` | Actual streaming from CineVault (legal gray area in UI) |
| RD magnet adding | Real-Debrid `/torrents/addMagnet` | One-click "Add to RD" from Torrentio results |
| MDBList batch enrichment | MDBList `POST /{provider}/{type}` | Fewer API calls for stats enrichment — directly solves Stats Enrichment Cap limitation above |
| MDBList list changes | MDBList `/lists/{id}/changes` | More efficient than snapshot diffing |
| Person gallery | TMDB `/person/{id}/images` | Multiple profile photos |
| Age ratings on cards | TMDB `/movie/{id}/release_dates`, `/tv/{id}/content_ratings` | PG/R/TV-MA badges |
| Keywords for AI recs | TMDB `/movie/{id}/keywords` | Refine mood-based recommendations |
| RD transcoded streaming | Real-Debrid `/streaming/transcode/{id}` | HLS/DASH streams for in-app playback (pairs with `/unrestrict/link`) |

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
