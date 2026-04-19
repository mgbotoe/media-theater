# CineVault — Cinematic Rehaul Plan

> Volatility note: plan files in `.claude/plans/` are session-scoped and get overwritten on new plan-mode runs. Duplicate this to `modular-herding-shamir-PRESERVED.md` after approval, or commit a copy to `docs/redesign/` in the repo.

## Context

CineVault (`C:\Workspace\Personal Projects\media-theater`, Next.js 16 + Tailwind v4) received a design critique identifying ~25 issues across 10 screens, consolidating into three themes:
1. No accent system (6+ unguided colors)
2. "Cinematic" promise not delivered — chrome is dashboard-default
3. Empty/default states unsolved

A companion prototype (`C:\Workspace\agents\dev-agent\.tmp\cinevault\`) defines the replacement language: ONE brand accent (ember), ONE semantic accent (signal-teal), editorial serif/sans/mono stack, grain-textured noir. Scope is the full app — not just the 5 prototype pages — and every existing feature is deliberate. Nothing gets removed without explicit sign-off.

Outcome: a token-led, phase-by-phase rehaul that preserves all 15 routes and ~50 components while retiring the accent sprawl and shipping the cinematic scaffolding the critique calls for. Branch: `redesign/cinematic-rehaul` (created, no commits yet).

---

## Design system anchors (locked)

**Accents (strict):**
- `--brand` = ember `oklch(0.62 0.17 30)` — CTAs, wordmark italic, current-context only
- `--brand-ink` = softened ember `oklch(0.78 0.12 35)` — brand-tinted text on dark
- `--live` = signal-teal `oklch(0.78 0.1 190)` — streamable/live/availability ONLY, everywhere
- Everything else: ink-grey tints (`--ink`, `--ink-2`, `--ink-dim`, `--ink-faint`, `--ink-whisper`, `--rule`, `--rule-2`, `--panel`, `--panel-2`, `--bg`, `--bg-2`)

**Retired from current app:** `--accent-gold`, `--accent-purple`, `--accent-purple-glow`. Usages in arc-tracker + a few stats subsections migrate to `--brand` or ink-grey (per-case decision in Phase 5/9).

**Typography (via `next/font`):**
- `--serif` = Fraunces (opsz 9..144, weights 400/500, italic 400/500) — headlines, editorial emphasis
- `--sans` = Inter (weights 400/500/600) — body, UI chrome
- `--mono` = JetBrains Mono (weights 400/500) — eyebrows, labels, page numbers, metadata
- Replaces current Space Grotesk + IBM Plex Sans

**Themes:**
- **Night Screening (dark)** — redesigned per prototype, noir warm-neutral, grain overlay at 6% opacity, sticky blur nav
- **Matinee (light)** — redesigned from scratch (prototype has no light theme). Warm cream ground (`#faf5f0`-adjacent), same ember+teal accents, same type. **Recommendation: design spec in Phase 0 ADR, implementation in Phase 9** (after dark is stable)

---

## Adoption strategy — tier map

From Phase-1 audit of all `src/components/**` + `src/app/**`:

| Tier | Surface | Count | Mechanism | Triggered by |
|------|---------|-------|-----------|--------------|
| **T1: Auto-adopt** | Components using `var(--*)` or Tailwind `@theme inline` mappings | ~15 | Token value change only | Phase 1 |
| **T2: Primitive-adopt** | Components importing `<Button>`, `<Badge>`, `<Card>`, `<ScoreRing>` (button has 10 imports, highest leverage) | ~26 | Primitive rewrite | Phase 2 |
| **T3: Custom rewrite** | Hard-coded color classes (`text-red-500`, `bg-purple-400/20`, etc.) | ~5 files, ~17 occurrences | Per-component redesign | Phase 4/5/9 |
| **T4: Feature-specific** | Features prototype doesn't cover but that Dina confirmed are deliberate (arc-tracker, convince/vote, RD integration, YIR personality) | ~9 files | Design decisions per feature (tokens + possibly new layouts) | Phase 5/6/9 |

**Critical nuance:** current primitives (button, badge, card) use Tailwind semantic class names like `text-text-primary` that map through the `@theme inline` block in `globals.css`. Changing token **values** while preserving token **names** auto-propagates through ~26 components. We alias retired tokens (e.g., `--accent-red` → `--brand`) during transition, then clean up in Phase 10.

---

## Phases

Each phase is its own commit on `redesign/cinematic-rehaul`. **Recommendation: one branch, phase-sized commits, single PR-to-master at end.** Reason: the phases are interdependent (phase 2 assumes phase 1's tokens), and master stays clean until everything is verified together. Alternative (phase PRs to master) doubles overhead for no real isolation benefit.

### Phase 0 — ADRs + feature inventory (docs only)
Create in `docs/redesign/`:
- `ADR-001-accent-system.md` — ember + teal, retirement of gold/purple, migration rules
- `ADR-002-typography.md` — Fraunces/Inter/JBM rationale + hierarchy rules (eyebrow/display/body/mono use cases)
- `ADR-003-theme-strategy.md` — Night Screening redesign now, Matinee redesign Phase 9, no theme broken in between
- `ADR-004-feature-inventory.md` — every route + component + feature + its tier + its phase

No code changes. Pure docs. Builder delegation candidate.

### Phase 1 — Tokens + fonts + grain
Files:
- `src/app/globals.css` — rewrite dark theme tokens per prototype; **keep Matinee tokens untouched for now** (no breakage); alias `--accent-red → --brand`, `--accent-teal → --live`; delete `--accent-gold`, `--accent-purple` after grep-confirming Phase 5/9 handles their call sites
- `src/app/layout.tsx` — swap `next/font` imports to Fraunces + Inter + JetBrains Mono, wire CSS vars
- `public/grain.svg` — noise texture asset (prototype inlines as data URL; extracted asset lets us reuse)
- Add `.grain` overlay div in root layout

**Verification:** toggle theme, confirm dark renders new tokens and Matinee still renders (old tokens). Biome check. Visual smoke: open homepage, stats, title detail.

### Phase 2 — Primitives rewrite
Files:
- `src/components/ui/button.tsx` — replace Tailwind color classes with `var(--*)` explicitly, add `.btn-primary` (ember) and `.btn-ghost` variants per prototype
- `src/components/ui/badge.tsx` — retire color variants (red/gold/purple), add semantic variants (`live`, `mono`, `default`)
- `src/components/ui/card.tsx` — rule borders, panel bg, no shadows by default (editorial)
- `src/components/ui/score-ring.tsx` — brand ember fill, consistent sizing
- **New:** `src/components/ui/section-head.tsx` — large serif page-number + eyebrow + italic title (prototype `SectionHead`). High reuse expected
- **New:** `src/components/ui/eyebrow.tsx` — standalone mono label primitive
- `src/components/layout/nav-bar.tsx` — CineVault italic wordmark, mono page links with ember underline, "now chip" for live count
- `src/components/layout/footer.tsx` — "The rule" editorial panel
- `src/components/layout/mobile-nav.tsx` — restyled but keep 5-tab structure (see Phase 9 for reduction question)

Tier 2 components inherit automatically after this phase.

### Phase 3 — Homepage
Files: `src/app/page.tsx`, `src/components/media/hero-banner.tsx`, `src/components/media/backdrop-hero.tsx`, `src/components/media/home-card-row.tsx`, `src/components/media/cinematic-row.tsx`, `src/components/media/featured-pick.tsx`, `src/components/media/home-personalized.tsx`

Changes per critique:
- Hero: subject-right composition, radial vignette, 3-tier badge hierarchy (primary/secondary/functional), consolidated rating (single CineVault score), "Open the dossier" CTA replacing play icon
- Rows: either editorial featured-pick card (with "why we chose this" copy) OR equal-size horizontal carousel — not 1-big+6-small hybrid
- Consolidate poster corner badges (critique: 4 badges is too many → max 2)
- "REEL 01 · HOMEPAGE · 2026 APR 18" side label for flavor
- Mood pills get a labeled strip `Tonight I feel…` OR move to /mood only (see Phase 9)

Preserve: continue-watching-row, because-you-watched, home-personalized, home-rd-wrapper, community-picks, mood-picks (restyled). Arc tracker showing on home stays.

### Phase 4 — Title detail
Files: `src/app/title/[id]/page.tsx`, `src/components/title/title-hero.tsx`, `src/components/title/title-info.tsx`, `src/components/title/title-external-links.tsx`, `src/components/media/ambient-section.tsx`, `src/components/media/rating-badge.tsx`

Changes:
- Single aggregated "CineVault score" front and center, source ratings demoted to a mono-pill strip with source glyphs
- Poster separation from backdrop (ring + shadow)
- Editorial display-serif title overprint (already working per critique — preserve)
- Backdrop duotone with ember tint for atmosphere (currently 5% opacity Brad Pitt face)
- Genre chips in ink-grey, not pastel purple

Preserve: cast-list, trailer-embed, ai-summary (section), arc-tracker panel, external links.

### Phase 5 — Stats + YIR (highest risk — YIR slide-story rework + 11 stats subsections)
Files:
- `src/app/stats/page.tsx`, `src/components/stats/stats-hero.tsx`, `stats-actors.tsx`, `stats-radar.tsx`, `stats-genres.tsx` — prototype-driven redesign
- **Preserve and restyle:** `stats-decades.tsx`, `stats-directors.tsx`, `stats-heatmap.tsx`, `stats-hidden-gems.tsx`, `stats-media-split.tsx`, `stats-patterns.tsx`, `stats-rating-distribution.tsx`, `stats-top-watched.tsx`, `stats-trakt.tsx`, `stats-year-links.tsx`, `stats-scroll-progress.tsx`. Tier 3 files (hard colors) get rewritten inline; Tier 2 files adopt from primitives
- `src/app/stats/year/[year]/page.tsx` + all `src/components/stats/year/*` — full slide-story treatment

Stats hero changes per critique:
- Kill "YOUR CINEVAULT" purple eyebrow (sixth color)
- One hero number, not three redundant metric pills
- Structured empty airspace (grain, thin rule, date tag)
- Backdrop: desaturated mosaic of many titles, not one cartoon

Viewer DNA: radar only. Kill the bar-chart duplicate.

YIR: convert to slide story (title/hours/director/genre/top/night/closer). `yir-hero.tsx` becomes intro slide; `yir-genres`, `yir-top-ten`, `yir-timeline` become in-slide content. `yir-personality` flagged as needing feature spec (question 3 below). `yir-watch-reveal` becomes night/closer slide variant. `yir-share-card` stays as standalone shareable (not in slide sequence).

### Phase 6 — Mood
Files: `src/app/mood/page.tsx`, `src/components/media/mood-picks.tsx`, `src/lib/moods.ts`

- Replace 3D emoji with tinted ambient cards (per prototype `Pages.jsx`) — each mood has a `--hue` var driving a subtle background wash
- Hierarchy, not 12 equal tiles: either weighted sizes OR top-3 prominence + secondary strip
- "Surprise Me" promoted to primary header ("In a rush? Surprise me") OR tucked below grid
- Drop "Let AI curate" marketing copy

### Phase 7 — Calendar
Files: `src/app/calendar/page.tsx`, `src/app/anime-calendar/page.tsx` (noted: this is a redirect alias, no design work beyond routing confirmation)

- Timeline scaffold rendered even when empty (14-day ruler, today marker, grey "no episodes" lines per day)
- "CALENDAR · Coming Up" eyebrow in mono, not teal (reserve teal for `--live` only)
- Tab pills (`This Week / 2 Weeks / Month`) promoted to H1-adjacent date range chooser

### Phase 8 — Platforms
Files: `src/app/platforms/page.tsx`, `src/app/platforms/[slug]/page.tsx`

Commit to "Pick Your Theater" metaphor:
- Each platform = marquee card with logo top, filmstrip of 5-6 current titles scrolling, spotlight vignette
- Normalize logo card backgrounds (current fidelity is mixed — Disney+/Max have brand boxes, Netflix/Hulu flat)
- `[slug]` page is the "inside the theater" view — full-width backdrop of platform's flagship title

### Phase 9 — Secondary pages + Matinee light theme
Files:
- `src/app/search/page.tsx`, `src/app/settings/page.tsx`, `src/app/watchlist/page.tsx`, `src/app/person/[id]/page.tsx`, `src/app/convince/[id]/page.tsx`, `src/app/vote/page.tsx`, `src/app/vote/[id]/page.tsx`, `src/components/vote/*`
- `src/app/globals.css` — redesign Matinee tokens from scratch (warm cream ground, editorial type stays Fraunces/Inter/JBM, ember + teal stay the same accents)

Secondary pages just inherit new nav/footer/primitives/tokens. No structural redesign — they become "correct" for free once tokens + primitives land. Hard-coded colors in `voter-form.tsx`, `vote-session-client.tsx`, anime-calendar tab get rewritten here.

Matinee light: paper-cream `#faf5f0`, deep-ink text `#1a1a2e`, keep all ember+teal+ink-grey semantic rules from dark. Same grain overlay, same editorial type.

Mobile refinements also belong here:
- Homepage hero: tall immersive image (70% viewport), title + ONE CTA overlay, rest behind "Read more"
- Bottom nav: **decision needed** — reduce to 3 primary + overflow sheet, OR keep 5 restyled (see question 4)
- Fix mood-pills-under-navbar z-index

### Phase 10 — QA + cleanup
- Biome check across entire repo
- Playwright smoke tests for every route
- Visual regression: screenshots before/after per route in `screenshots/redesign/`
- Grep for retired tokens (`--accent-gold`, `--accent-purple`, `text-purple-`, `bg-yellow-`, etc.) — should be zero
- Theme toggle manual QA: every page in both Matinee and Night Screening
- Run vitest suite
- Write CHANGELOG entry
- Squash-merge PR to master

---

## Features at risk — none proposed for removal

All deliberate features are preserved and redesigned, not cut:
- Arc tracker (anime narrative arcs) — T3 rewrite with new ember tint for arcs
- Convince + Vote Night — adopt primitives, ink-grey tokens; voter-form hard colors replaced
- Real-Debrid — adopt badge + teal `--live` token
- Community picks — adopts row primitive
- Ambient section — adopts tokens
- AI summary — adopts tokens
- Anime calendar — confirmed as alias, no separate design
- Watchlist / Settings / Person / Search — adopt tokens + primitives
- All stats subsections — preserved, T2 auto-adopt + a few T3 rewrites
- All YIR subsections — preserved, remapped into slide story or kept as orthogonal (personality, share-card)

If during implementation we discover a feature is actually duplicative or broken, we pause and discuss before touching it. Never silent removal.

---

## Critical files reference

- `src/app/globals.css` — single source of truth for tokens (Phase 1, Phase 9)
- `src/app/layout.tsx` — font wiring, grain overlay (Phase 1)
- `src/components/ui/button.tsx` — highest-leverage primitive (10 imports) (Phase 2)
- `src/components/layout/nav-bar.tsx` — wordmark + nav language (Phase 2)
- `src/components/media/hero-banner.tsx` + `backdrop-hero.tsx` — home hero composition (Phase 3)
- `src/components/title/title-hero.tsx` — title detail hero (Phase 4)
- `src/components/stats/year/*` — YIR slide transformation (Phase 5)
- `src/app/mood/page.tsx` — emoji-to-ambient-card replacement (Phase 6)
- `src/app/platforms/page.tsx` — marquee commitment (Phase 8)

Prototype reference files at `C:\Workspace\agents\dev-agent\.tmp\cinevault\`: `styles.css`, `hero.css`, `detail.css`, `stats.css`, `pages.css`, `components/Shell.jsx`, `components/Home.jsx`, `components/TitleDetail.jsx`, `components/Stats.jsx`, `components/Pages.jsx`, `components/YIR.jsx`.

---

## Verification (end-to-end)

After each phase:
- `npm run check` (Biome) — must pass
- `npm run typecheck` — must pass
- `npm run build` — must pass
- `npm run test` (vitest) — no regressions
- Manual: open every affected route in both themes (Matinee + Night Screening), confirm no broken styling
- Visual: capture screenshot diff vs pre-phase baseline

Before merge to master:
- Full Playwright run (e2e)
- Smoke checklist:
  - [ ] Every route renders in dark + light
  - [ ] No console errors
  - [ ] No hard-coded colors remain (grep check)
  - [ ] Theme toggle works on every page
  - [ ] Mobile viewport (375px) works on homepage, title detail, stats, mood
  - [ ] All API integrations still render (Trakt, TMDB, MDBList, RD, Claude)
  - [ ] YIR slide story auto-advances + pauses on tap + navigates via chevrons
  - [ ] Biome + typecheck + build + vitest all green

---

## Edges & risks (caught in pre-commit audit)

**1. Arc tracker — canon signifier.** `arc-progress-bar.tsx` uses `bg-purple-500` for canon and `bg-text-secondary/50` + diagonal stripes for filler. Filler already has a pattern signifier, canon is color-only. **Resolution:** canon → `--brand` (ember), filler → `--ink-faint` + existing stripe. Reinforces brand as "featured/emphasized". Baked into Phase 4 (title detail) since arc tracker lives there.

**2. Rating colors (score-ring) — scoped exception.** 4-tier rating tokens (`--rating-great/good/meh/bad` = teal/green/gold/red) are used in `score-ring.tsx`, `rating-badge.tsx`, `stats-rating-distribution.tsx`. Under strict one-brand-one-signal this reintroduces 4 colors. **Resolution:** ADR-001 documents rating colors as a *scoped exception* limited to these three components only — universally understood green-good/red-bad convention preserved, but they never leak into app chrome. Teal stays as rating-great AND `--live` (low collision risk — score-rings are localized).

**3. RD vs streamable — semantic collision on `--live`.** `rd-badge.tsx` (Real-Debrid = torrent cached locally) and `streaming-badge.tsx` (Netflix/Max/etc = legal VOD) can both render teal. Distinct user actions (unlicensed torrent playback vs provider stream). **Open question — see below.**

**4. "Now chip" live count — backend gap.** No `/api/stats/streamable-today` endpoint exists. Nav "3 streamable tonight" pulsing chip in prototype commits to data we don't have. **Open question — see below.**

**5. Service worker cache bust.** `sw-register.tsx` + `public/sw.js` cache static assets. After redesign, users need a forced reload. Baked into Phase 10: bump SW version (query param or version constant), documented in ADR-003.

**6. Grain overlay — light theme blend.** `mix-blend-mode: overlay` works on dark, inverts on light. **Resolution:** Night Screening uses `overlay` at 6% opacity; Matinee uses `soft-light` at 3% opacity. Baked into Phase 9 when Matinee is designed.

**7. Mobile nav safe-area.** `mobile-nav.tsx` doesn't handle `env(safe-area-inset-bottom)` — iOS home indicator clips bottom nav. **Resolution:** add `padding-bottom: env(safe-area-inset-bottom)` in Phase 2 when nav is restyled.

**8. Fonts — clean swap path.** `layout.tsx` already uses `next/font/google` with CSS variables. Swap is a 3-line imports change. No `@import` lock-in. Confirmed low risk.

**9. Error/loading/not-found pages — auto-adopt.** All use semantic classes (`text-accent-red`, `bg-surface`, `text-text-primary`, `<Skeleton>`). T1/T2 — inherit automatically from Phase 1 + 2. No per-page work needed.

**10. Empty states — minimal existing debt.** Beyond calendar, other pages return data gracefully or don't have dedicated empty designs. Low priority for this rehaul — flag any that surface during Phase 9.

**11. Third-party branding safe.** Streaming services use `STREAMING_SERVICES` constant with provider colors. No Trakt/TMDB/MDBList logos in components. Accent retirement doesn't touch legal branding.

**12. Tests — low collision risk.** Test class names use semantic tokens (`bg-accent-teal`, `text-rating-great`), which we preserve through the `@theme inline` mapping. No hard hex assertions.

---

## Decisions (resolved with Dina 2026-04-18)

1. **Matinee light theme:** redesigned in Phase 9 from scratch. Dark tokens swap in Phase 1, Matinee stays on current tokens during the transition (no breakage), then gets proper editorial cream-tone redesign in Phase 9 before merge. Ships as one PR with both themes new.
2. **Branch strategy:** one branch (`redesign/cinematic-rehaul`), phase-sized commits, single squash-merge PR to master at Phase 10. No intermediate merges.
3. **YIR personality:** dedicated slide inserted between genre and top. Slide sequence becomes 8 slides: title → hours → director → genre → **personality** → top → night → closer. `yir-personality.tsx` gets restyled as a slide composition (one-liner + superlatives + deep-read teaser that expands inline on tap).
4. **Mobile bottom nav:** keep 5 tabs (Home/Stats/Mood/Calendar/Theaters), restyled per new system. No "more" sheet.
5. **RD vs streaming:** both render `--live` teal. RD gets a zap glyph to signal mechanism. Semantic is "watchable right now" for both. Baked into Phase 4 (rd-badge restyle).
6. **Now chip:** client-derived count from homepage-loaded data. Chip renders only on routes where the data is in memory; graceful hide elsewhere. No new API. Baked into Phase 2 (nav-bar).

---

## Scope & pacing

11 phases. Expected to span multiple sessions — bounded by context-window TTL and decision gates (not hours). Phases 0–2 land cleanly in this session and unblock all downstream work without breaking the app. Phases 3–5 are per-page work that benefits from fresh context per session. Phase 9 (Matinee + secondary pages) and Phase 10 (QA) can land in the final session.

**Session boundaries matter more than hours:** each session reads fresh code + CLAUDE.md + relevant components; splitting phases across sessions keeps each batch focused and cache-friendly.
