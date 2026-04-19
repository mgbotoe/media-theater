# ADR-004: Feature inventory + per-component tier map

**Status:** Accepted (2026-04-18)
**Context:** Cinematic rehaul (branch `redesign/cinematic-rehaul`)

## Purpose

Every deliberate feature in CineVault survives the rehaul. This document is the audit trail: what exists, which tier of adoption it falls into, which phase touches it, and what design decision (if any) has been made for it.

## Tier definitions

- **T1 — Auto-adopt via tokens.** Component uses `var(--*)` or Tailwind `@theme inline` class names that map to tokens. Phase 1 token swap propagates for free.
- **T2 — Primitive-adopt.** Component uses `<Button>`, `<Badge>`, `<Card>`, `<ScoreRing>`, `<SectionHead>`, `<Eyebrow>`, or `<Skeleton>`. Phase 2 primitive rewrite propagates.
- **T3 — Custom rewrite.** Hard-coded color classes (`text-red-500`, `bg-purple-400/20`). Needs per-component Phase 4/5/9 work.
- **T4 — Feature-specific design.** Not in the prototype; needs intentional design decision beyond token/primitive adoption.

## Routes (all 15 preserved)

| Route | Tier | Phase | Notes |
|-------|------|-------|-------|
| `/` | T2 | 3 | Home hero redesigned; rows use primitives |
| `/title/[id]` | T2 + T3 | 4 | Hero + ratings redesigned; arc tracker panel T4 |
| `/person/[id]` | T2 | 9 | Image grid + filmography adopts primitives |
| `/mood` | T4 | 6 | Emoji replacement; mood cards redesigned |
| `/watchlist` | T2 | 9 | Card grid adopts primitives |
| `/calendar` | T4 | 7 | Empty-state timeline scaffold |
| `/anime-calendar` | T1 | 7 | Confirmed as redirect alias to `/calendar?tab=anime` |
| `/search` | T2 | 9 | Adopts primitives |
| `/stats` | T2 + T3 | 5 | Hero redesigned; 11 subsections adopt or T3 |
| `/stats/year/[year]` | T4 | 5 | Slide-story transformation |
| `/platforms` | T4 | 8 | Theater marquee metaphor |
| `/platforms/[slug]` | T4 | 8 | Inside-the-theater view |
| `/settings` | T2 | 9 | Adopts primitives |
| `/vote` + `/vote/[id]` | T3 | 9 | `voter-form` hard colors rewritten |
| `/convince/[id]` | T2 | 9 | Adopts primitives |

All error.tsx / loading.tsx / not-found.tsx files: **T1** — auto-adopt.

## Components (~50 preserved)

### Primitives (src/components/ui)

| File | Tier | Phase | Action |
|------|------|-------|--------|
| `button.tsx` | T1→ | 2 | Rewrite using `var(--*)` — 10 imports propagate |
| `badge.tsx` | T1→ | 2 | Retire color variants; add `live`, `mono`, `default` |
| `card.tsx` | T1→ | 2 | Rule borders, panel bg, no default shadows |
| `score-ring.tsx` | T1 | 2 | Minor retune; rating colors preserved per ADR-001 |
| `skeleton.tsx` | T1 | — | Already compliant |
| `animated-counter.tsx` | T1 | — | Already compliant |
| `animate-in.tsx` + `stagger-children.tsx` | T1 | — | Already compliant |
| `section-head.tsx` | **new** | 2 | Large serif page-number + eyebrow + italic title |
| `eyebrow.tsx` | **new** | 2 | Standalone mono label primitive |

### Layout (src/components/layout)

| File | Tier | Phase | Notes |
|------|------|-------|-------|
| `nav-bar.tsx` | T2 | 2 | Italic wordmark + mono links + client-derived now-chip |
| `mobile-nav.tsx` | T2 | 2 | Safe-area inset; keep 5 tabs |
| `footer.tsx` | T2 | 2 | "The rule" editorial panel |
| `theme-toggle.tsx` | T1 | — | No changes |
| `route-progress.tsx` | T1 | — | No changes |
| `scroll-to-top.tsx` | T1 | — | No changes |
| `sw-register.tsx` | T1 | 10 | Version bump for cache bust |
| `trakt-auto-sync.tsx` | T1 | — | No changes |

### Media (src/components/media)

All preserved. Per-file phase assignments:

- **Phase 3 (Homepage):** `hero-banner`, `backdrop-hero`, `home-card-row`, `cinematic-row`, `featured-pick`, `home-personalized`, `home-continue-watching`, `home-rd-wrapper`, `continue-watching-row`, `because-you-watched`, `community-picks`, `pick-back-up-row`, `leaderboard-row`, `mood-picks`, `recently-watched`, `tilt-poster-row`, `scroll-row`, `spotlight-grid`, `tv-card-row`, `expanding-row`, `card-actions-overlay`, `section-header`
- **Phase 4 (Title):** `ambient-section`, `rating-badge`, `ai-summary`, `trailer-embed`, `arc-tracker`, `arc-detail-panel`, `arc-edit-modal`, `arc-progress-bar`, `cast-list`, `streaming-badge`, `rd-badge`, `rd-toggle`, `rd-watch-option`
- **Phase 7 (Calendar):** `anime-badge`, `trakt-progress-bar`
- **Other:** `new-badge` (T1), `poster-fallback` (T2)

### Stats (src/components/stats)

All 11 subsections + scroll-progress preserved. **Phase 5:**
- Redesigned: `stats-hero`, `stats-actors`, `stats-radar`, `stats-genres`
- Restyled only: `stats-decades`, `stats-directors`, `stats-heatmap`, `stats-hidden-gems`, `stats-media-split`, `stats-patterns`, `stats-rating-distribution`, `stats-top-watched`, `stats-trakt`, `stats-year-links`, `stats-scroll-progress`
- `animated-bar.tsx` + `shared.tsx` — T1

### Stats/Year (src/components/stats/year)

All preserved. **Phase 5:**
- `yir-hero` → intro slide
- `yir-genres` → genre slide content
- `yir-top-ten` → top slide content
- `yir-timeline` → hours slide variant
- `yir-personality` → **new slide** between genre and top (per ADR-006 decision summary: restyled as slide composition with one-liner + superlatives + expandable deep-read)
- `yir-watch-reveal` → night/closer slide variant
- `yir-share-card` → standalone shareable, not in slide sequence
- `compute-year-stats.ts` + `year-themes.ts` → T1 (logic only)

### Title (src/components/title)

All preserved. **Phase 4:**
- `title-hero.tsx` — hero redesigned
- `title-info.tsx` — adopts primitives
- `title-external-links.tsx` — mono-pill strip with source glyphs
- `tv-status-badge.tsx` — T2

### Vote (src/components/vote)

All preserved. **Phase 9:**
- `convince-button.tsx` — T2
- `convince-card.tsx` — T2
- `vote-results.tsx` — T2
- `voter-form.tsx` — T3 (hard red colors rewritten)

## Hard-coded color files (T3 rewrite list)

From Phase 1 audit:
1. `src/components/media/arc-tracker.tsx` — purple canon color → `--brand` (Phase 4)
2. `src/components/media/arc-detail-panel.tsx` — purple accents → `--brand` (Phase 4)
3. `src/components/media/arc-progress-bar.tsx` — purple canon → `--brand`; filler stays dimmed + stripe (Phase 4)
4. `src/components/vote/voter-form.tsx` — red accents → `--destructive` or ink (Phase 9)
5. One of the vote-session-client files — red → `--destructive` (Phase 9)
6. Anime calendar tab indicator — red → ink (Phase 7, as part of calendar restyle)

Target: after Phase 10, grep for `text-purple-`, `bg-purple-`, `text-yellow-`, `bg-yellow-` returns zero matches.

## API routes

No changes. The rehaul doesn't touch `/api/**`. Exception: the nav "now chip" count is derived client-side from existing homepage data (no new endpoint, per resolved decision 6).

## Preserved features (none removed)

- Arc tracker (anime narrative arcs) — canon/filler distinction preserved via `--brand` + stripe
- Convince + Vote Night — all routes + components survive
- Real-Debrid — teal + zap glyph
- Community picks
- Ambient section
- AI summary (title detail)
- Anime calendar (alias)
- Watchlist
- Person detail
- Settings
- All stats subsections
- All YIR subsections (personality gets elevated to dedicated slide)
- Service worker
- Trakt auto-sync
