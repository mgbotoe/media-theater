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
- File: `src/components/ui/button.tsx` (or wherever Button lives)
- Flagged by Settings Builder: `variant="teal"` and `variant="ghost-danger"` have no canonical equivalents
- Either define canonical variants (`ghost`, `primary`, `live`, `danger`) or remap existing to canonical set
- Ripples: wherever those variants are used in settings (Sync Now / Refresh Counts / Disconnect)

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
