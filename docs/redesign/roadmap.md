# CineVault Redesign Roadmap

Active queue post-Tier-0. Items listed in shipping order. Check off as they ship.
Source of truth for what's next — preferred over session memory.

**Current branch:** `redesign/tier-0-root-causes`

---

## In flight

- [ ] **Media components sweep** — Builder delegated, running in 3 chunks. Scope: `src/components/media/**` (31 files, 171 drift hits). Already shipped: `refactor(media): chunk A/B/C` commits expected.

---

## Immediate next (after Media Builder reports)

### 1. Spotlight grid B (compact magazine)
- File: `src/components/media/spotlight-grid.tsx`
- Current: 2-row 2×2 featured + 6 small (~750px tall)
- Target: 2-row compact, big portrait card + 4 small cards (2×2 alongside) — ~500-550px
- Shows 5 titles (down from 7)
- Dina picked **B** over A (1-row with backdrop) — B preserves portrait big card hierarchy

### 2. Button primitive sweep
- ✓ Canonical set defined: `primary` / `ghost` / `live` / `danger-ghost` (shipped `adef147`)
- ✓ `teal` → `live` migrated (Sync Now, Refresh Counts)
- ✓ `ghost-danger` → `danger-ghost` migrated (Disconnect)

**Follow-up cleanup (same variant consolidation):**
- `secondary` variant (3 uses: `app/not-found.tsx`, `app/error.tsx`, `app/title/[id]/error.tsx`) — visually near `ghost`, consolidate
- `outline` variant (4 uses: `settings/trakt-import.tsx` ×3, `settings/sync-status.tsx`, `settings/data-export.tsx`) — visually near `ghost`, consolidate
- `purple` variant — zero call sites, dead code to remove

### 3. Complete-the-Catalog Trakt CTA (feature)
- Biggest remaining feature work (~150-200 LOC new infra)
- Needs:
  - `POST /sync/watchlist` helper in `src/lib/trakt.ts`
  - Server route at `src/app/api/trakt/watchlist/add/route.ts`
  - Client hook `useAddToWatchlist` in `src/lib/hooks/`
  - Button on Known For section (`src/app/person/[id]/known-for-grid.tsx`): "Add {N} unseen must-sees to watchlist →"
  - Optimistic update + error toast
- Must: keep sequential (not parallel) — new Trakt write contract needs alignment

---

## Completeness items (queued)

### 4. YIR slideshow conform
- Path: `src/components/stats/year/**`
- Components: `yir-slideshow`, `yir-personality`, `yir-watch-reveal`, `yir-top-ten`, `yir-share-card`, `yir-genres`, `yir-timeline`
- Deferred from Stats sweep (Option 3 scope was route + top 5 panels only)
- Entry flow: `/stats` → new year rail (/Act I) → `/stats/year/[year]` — YIR is the endpoint, should match upstream editorial treatment
- Estimated 30-40 drift hits across ~8 files

### 5. Vote + Convince pages
- Paths: `src/app/vote/**` + `src/app/convince/**`
- Both still on old chrome (never touched in the page-by-page sweep)
- Less-visited surfaces but visible when you do hit them

### 6. Share view review
- Path: `/share/*` routes
- Confirm editorial treatment survives in public-read-only flow (no auth, no diary, no RD availability)
- Spot-check: all retokenized pages render correctly for anonymous / seeded-data user

### 7. Error boundary parity
- Currently only `mood/error.tsx` and `stats/error.tsx` got the editorial rewrite
- Missing: watchlist, calendar, person, title, platforms route-level error boundaries
- Pattern: mono eyebrow + serif italic H2 + serif italic body + ghost retry button (mirror mood/error)
- Also: any missing `not-found.tsx` equivalents

### 8. Hero Banner post-sweep verify
- File: `src/components/media/hero-banner.tsx`
- Edited mid-session (trailer URL + directors); re-audit after Media Builder finishes
- Make sure nothing was regressed by the batch sweep

---

## Audit infrastructure

### 9. `/dev/patterns` reference page
- New route: `src/app/dev/patterns/page.tsx`
- Renders every canonical primitive in one place: eyebrow variants, section heads, all button variants, chips, KPI ledger, all card types (grid/row/spotlight/hero), empty state, loading state, error state, filter pill group
- Visual source-of-truth; if a token breaks, visible immediately
- Gated: dev-only, never in prod

### 10. Drift grep CI script
- New: `scripts/check-drift.sh` or Biome custom rule
- Pattern: `text-text-|bg-surface|border-border|font-heading|rounded-xl|rounded-2xl|shadow-\[|text-accent-`
- Runs on pre-push / PR CI
- Fails build if new drift introduced
- Allowlist for legitimate exceptions (rating-distribution palette)

### 11. Playwright structural test suite
- New: `tests/visual/structure.spec.ts`
- Per-route assertions: `every .section-head has .eyebrow`, `every button matches canonical variant classes`, `no inline shadow/drop-shadow/filter`
- Also: basic contrast ratios on key text
- Covers: home, title, person, search, watchlist, calendar, mood, platforms, stats, settings

### 12. Visual regression on 5 critical routes
- Playwright snapshot comparison on: home, title, person, search, stats
- Scope limited deliberately — maintenance cost per-route is high
- Golden snapshots committed; diff threshold configured
- Mobile 375px + desktop 1440px viewports

### 13. Docs consolidation
- Merge: `canonical-spec.md` + `component-patterns.md` + `cohesion-audit-v2.md` into `docs/redesign/README.md`
- Keep the 3 originals as archive with `-ARCHIVE` suffix
- README becomes the one place to onboard new work

---

## Known bugs / tech debt

### BYW pattern row never renders
Investigated 2026-04-19, not solved. After multiple attempts (90-day window removal, dedup-before-slice fix), pattern row still doesn't surface.

Symptoms: BYW shows 2 "Because you loved" + 2 "Because you finished" rows, but no 5th pattern row with eyebrows like `BECAUSE YOU'RE ON A [X] streak.` / `BECAUSE YOU KEEP CHOOSING [X].` / `BECAUSE YOU'VE BEEN ON A [X] kick.` / `BECAUSE OF YOUR [X] run.`

Confirmed working:
- `/api/diary-patterns` endpoint is reachable and returns patterns when given dummy input (tested via Playwright)
- BYW client DOES POST to /api/diary-patterns with 30 titleIds
- Dedup of titleIds works — we iterate fine

Unknowns / next steps to investigate:
- **Thresholds may still be too strict for user's actual data** — director≥3, actor≥3, genre≥4, studio≥2. With 30 unique recent titles, user's catalog may not hit these. Try loosening (director≥2, genre≥3).
- **Credit fetch costs / failures** — diary-patterns server route fetches credits per title. If those fail or throw, patterns aggregate empty. Server logs may show the issue.
- **Pattern endpoint may return `[]`** — could add logging server-side to see what credits actually come back per title.
- **The inner recommendation fetch per pattern** may return <3 cards after hide-filter. If so, row falls below MIN_CARDS threshold and is dropped silently.

Workaround: add a log in the fetchAllSignals flow to see where patterns drop — "no patterns from endpoint" vs "patterns exist but recommendations empty" vs "recommendations exist but filtered to <3 cards."

---

## Debugging / correctness investigations

### 16. Trakt TV sync — possibly broken (investigate)
Dina reports Trakt TV sync may not be working. Needs debugging session.

Scope to check:
- `src/lib/trakt.ts` — endpoints used for TV watch history / episode progress / watchlist pull
- `src/lib/hooks/tv-progress-context.tsx` + `src/lib/hooks/use-tv-progress.ts` — how Trakt episode data flows into the UI
- `src/app/api/trakt/**/route.ts` — are the server routes returning fresh data? cache TTLs correct?
- `src/components/media/trakt-progress-bar.tsx` + `src/components/media/tv-progress.tsx` — display layer
- `src/app/settings/trakt-import.tsx` + `sync-status.tsx` — reimport flow, last-sync timestamp
- Token refresh logic — is OAuth access token expiring and not refreshing cleanly?
- Cache layer — Turso `calendarEpisodes` table, `tvProgress` table (if they exist)

Reproduction steps to gather first:
- What specifically is broken — episode counts stale? Shows not appearing as completed? Calendar missing scheduled eps?
- When did it last work — is this a regression from a recent change?
- Does pulling a fresh Trakt import (Settings → Trakt Import) fix it, or does the data stay stale?

Deliverable: diagnostic matrix + root-cause + fix. Investigation-only first pass, fix proposal before code changes.


### 15. Watched-items-hiding audit + fix
Investigation done (2026-04-19). Findings documented; fix scope locked.

**Canonical "hide for discovery" rules (Dina confirmed):**
- **Movies:** hide if any diary entry exists (once watched, stays hidden — even old watches; rewatch discovery is not desired)
- **TV:** hide ONLY if Trakt-completed (all aired episodes watched). Diary entry alone is NOT sufficient — single diary entries on TV shows often represent partial watches (e.g. pilot check-ins). Trakt-completion semantic auto-handles currently-airing shows: when new eps drop, Trakt un-completes, show re-enters discovery.

**Per-surface filter policy:**

| Surface | Filter? | Predicate |
|---------|---------|-----------|
| Home rows (Trending/New/TV/Seasonal/Anime/Box Office) | ✓ | canonical |
| Title — You Might Also Like | ✓ | canonical |
| Title — Collection/franchise | ✗ | show all |
| Platforms content browser | ✓ | canonical |
| Mood recommendations | ✓ | canonical |
| Person — Filmography/Known For/Company Kept | ✗ | show with ★ seen markers |
| Search results | ✗ | show all |
| Watchlist | ✗ | it's your queue |
| Calendar | ✗ | mark watched w/ opacity, don't hide |
| Stats | ✗ | shows watched by definition |

**Fix plan:**

1. Extract `shouldHideForDiscovery(item, entries, completedShowIds)` predicate to `src/lib/watched-filter.ts` (new file)
2. Update `src/components/media/watched-filter.tsx` — remove `watchedTvIds.has(item.id)` clause; TV only hides on `completedShows.has(item.id)`
3. Update `src/app/mood/mood-client.tsx` — replace flat `watchedIds` filter with the shared predicate
4. Document in `docs/redesign/canonical-spec.md` — add "Watched for discovery" section with the two rules
5. No tests yet (covered by manual QA + future Playwright structural suite)

**Follow-up: migrate remaining flat-watchedIds sites to shared predicate (same bug class):**
- `src/app/platforms/[slug]/platform-hero.tsx` (lines 29, 34) — watched count for the platform hero
- `src/components/media/community-picks.tsx` (line 17)
- `src/components/media/hero-banner.tsx` (line 85) — the "pick unwatched hero" logic
All three do `new Set(entries.map((e) => e.titleId))` with no mediaType split. Same class of TV partial-diary bug. Should use `buildWatchedContext` + `shouldHideForDiscovery` from `src/lib/watched-filter.ts`.

---

## Accessibility audit (separate pass)

### 14. A11y pass
- Contrast ratios (WCAG AA minimum, AAA where easy): ink-faint on bg-panel, mono labels on overlays
- Keyboard nav: tab order, focus-visible, skip-links, focus traps in modals
- Screen reader labels: ambient/decorative elements have `aria-hidden` where appropriate
- Alt text audit (posters have alt = title; some may be missing)
- Reduced motion: respect `prefers-reduced-motion` on all animations
- Blocked on: Media sweep finishing (many components affected)

---

## Deferred (low priority)

- **Diary entry director chip** — DiaryEntry type extension; no diary grid UI exists to surface it
- **Keyboard shortcuts** (j/k nav, ?-for-help, cmd+k palette) — feature work
- **Bundle size audit** — post-everything, check tree-shaking is working
- **Dead code scan** — similar pattern to anime-calendar (found legacy unused files during sweep)
- **Mobile gesture polish** — swipe nav, pull-to-refresh — feature work
- **Telemetry** — what pages hit, where users bounce — feature

---

## Completed (Tier 0 + sweep work, for context)

- ✓ Canonical spec extraction + 162-file audit v2
- ✓ Tier 0: root-cause fixes (date range bug, nav/banner, share-view data)
- ✓ Tier 1: Search page editorial rebuild + bug fixes (everything pill, symmetry)
- ✓ Tier 1.B: Watchlist editorial rebuild (head + tier-less row list)
- ✓ Tier 1.C: Person page full editorial DETAIL rebuild (hero + ledger + known-for + filmography + timeline + company-kept + photo-gallery)
- ✓ Title Detail conform (eyebrow + numbered sections + poster rebuild + history + KPI ledger + seasons grid + layout tuning)
- ✓ Calendar INDEX conform (all 5 components)
- ✓ Mood INDEX conform (error boundary only — page already canonical)
- ✓ Platforms INDEX conform (hero + chips + filter)
- ✓ Stats INDEX conform (route + top 5 panels) + YIR rail reflow (Archive moved to Act I)
- ✓ Anime Calendar dead code deletion
- ✓ Settings INDEX conform (all 6 panels)
- ✓ Trending Now spotlight rebuild (restored hierarchy + retokenized)

---

## How to update this roadmap

- Check items off as they ship
- Move shipped items to **Completed** section
- Add new items as they arise in discussion
- Commit updates alongside the work they track (don't batch)
- If an item grows too big, split into a sub-roadmap (e.g. `roadmap-cta.md`)
