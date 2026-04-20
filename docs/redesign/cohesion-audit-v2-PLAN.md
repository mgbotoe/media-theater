# CineVault Design Cohesion Audit — Round 2

> **Volatility note:** this plan file gets overwritten on the next plan-mode run. Copy to `docs/redesign/cohesion-audit-v2-PLAN.md` after approval if you want it durable.

## Context

Round 1 of the audit (saved at `docs/redesign/cohesion-audit-2026-04-19.md`) was grep-based and spot-read. You said you're "500% sure" it missed things. You're right. Known gaps:

1. **Grep coverage was partial.** Searched `rounded-xl/2xl/3xl`, `shadow-[`, `font-bold`, `text-accent-*`. Did NOT search `rounded-lg/md/[Npx]/full`, tailwind shadow aliases `shadow-lg/md/sm/xl`, `bg-gradient-*`, `hover:scale-*`, `animate-*`, `blur-*`, `backdrop-blur-*`, `text-white`, `bg-white`, ring utilities, opacity debt.
2. **Spot-read, not full-read.** Agents read file tops/middles; long component tails went unaudited.
3. **No comparison to source-of-truth.** The audit checked against a vague "editorial aesthetic" rather than the handoff's CSS spec (exact px values, tracking values, corner radii, type ramps). Canonical spec now extracted (Phase 1 — see below).
4. **Missed files.** error.tsx / loading.tsx / not-found.tsx, opengraph-image.tsx generators, co-located clients, shared UI primitives — none were in scope.
5. **No peer review.** One pass, no sanity check. Missed findings stayed missed.
6. **Only master, ignored branches.** Didn't flag which findings are already-resolved on `redesign/extras-pages`.

**Outcome for round 2:** a grid audit (files × 12 check categories) against the extracted canonical spec, with peer-review cross-check. No code changes — just a rigorous delta report.

---

## Phase 1 output — already complete

### Canonical design spec (Source of Truth)
Extracted from handoff bundle CSS + JSX at `C:\Workspace\agents\dev-agent\.tmp\cinevault-handoff\design-a-website-for-someone-in-the-ai-industry\project\`. Key anchors:

- **Tokens:** `--bg/bg-2/panel/panel-2`, `--ink/ink-2/ink-dim/ink-faint/ink-whisper`, `--rule/rule-2`, `--brand/brand-ink/brand-dim`, `--live`, type vars `--serif/sans/mono`
- **Fonts:** Fraunces (serif), Inter (sans), JetBrains Mono (mono)
- **Type ramp:** display clamp(64-360px), section head h2 44px, body 15px, eyebrow 11px with 0.2em tracking uppercase, mono labels 10-11px with 0.14-0.2em tracking
- **Corner radii:** **0px default** (sharp noir), 2px for buttons/genre badges, 50% for avatars/portraits, 6px only for frosted-blur rare cases. **NOT** `rounded-sm` as round-1 misstated.
- **Shadows:** **none on editorial cards.** Exceptions: `.now-dot` glow (0 0 10px var(--live)), hero vignette inset, poster hover brand-ring.
- **Eyebrow format:** `<div class="eyebrow"><span class="num">/NN/</span> LABEL [optional ●mark]</div>` — numbered span in `--brand-ink`, mark in `--brand`.
- **Transitions:** 0.2s (buttons), 0.15s (nav links), 0.3s (poster hover). No arbitrary durations.
- **Breakpoint:** single `@media (max-width: 860px)`.

Full spec will live at `docs/redesign/canonical-spec.md` once audit lands.

### File inventory — 162 files
From `src/app/**/*.tsx` + `src/components/**/*.tsx` + `src/app/globals.css`. Categorized by domain and role:

| Code | Count | Domain |
|------|-------|--------|
| R — Route files | 27 | incl. every `page.tsx`, `layout.tsx`, `error.tsx`, `loading.tsx`, `not-found.tsx`, `opengraph-image.tsx` |
| C — Route clients/content | 35 | search-client, mood-client, calendar-content, watchlist-content, stats-profile, year-client, person filmography, etc. |
| L — Layout chrome | 9 | nav-bar, mobile-nav, footer, theme-toggle, route-progress, scroll-to-top, sw-register, trakt-auto-sync, demo-route-guard |
| M — Media components | 44 | home rows, featured-pick, hero-banner, backdrop-hero, cast-list, badges (streaming/rating/watched/anime/new/rd), arc-tracker subsystem, watched-filter, etc. |
| S — Stats components | 17 | 11 subsections + hero + radar + actors + genres + animated-bar + shared |
| Y — YIR components | 8 | hero, slideshow, personality, share-card, top-ten, timeline, genres, watch-reveal |
| T — Title components | 4 | title-hero, title-info, title-external-links, tv-status-badge |
| V — Vote components | 4 | convince-button, convince-card, vote-results, voter-form |
| U — UI primitives | 10 | button, badge, card, eyebrow, section-head, score-ring, skeleton, animate-in, animated-counter, stagger-children |
| X — CSS / styles | 1 | globals.css |
| ? — Context providers (render JSX) | 4 | diary-context, rd-context, trakt-progress-context, tv-progress-context |

**High-complexity hotspots (>200L):** mood-client (588), yir-slideshow (412), person page (348), home page (305), title-info (291), stats-profile (285), year-client (273), search-client (277), trakt-import (257), search-filters (244), because-you-watched (242), stats-radar (239), hero-banner (237), calendar-content (228), arc-tracker (226).

---

## Phase 2 — Audit methodology (grid)

### 12 check categories (refined against canonical spec)

Each category has a specific canonical rule and a prioritized flag set:

1. **Fonts** — `font-heading`/`font-serif` must resolve to Fraunces; `font-body`/`font-sans` to Inter; `font-mono` to JetBrains Mono. Flag: explicit `font-bold` where Fraunces serif already carries weight (should be `font-medium` or `font-normal`). Flag: sans-font on H1/hero.
2. **Type ramp** — headings hit canonical sizes: H1 hero clamp(56-120px), section head 44px, eyebrow 11px with `0.2em` tracking. Flag: `text-3xl font-bold` dashboard-ladder; non-canonical sizes on headings.
3. **Colors — tokens only.** Flag: hard hex/rgb, `text-white`, `bg-white`, `text-red-N`, `text-yellow-N`, `bg-purple-N`. Flag: `text-accent-gold`, `text-accent-purple` class names (aliased but stale). Flag: `--live` used outside availability context. Flag: `--brand` used on non-CTA (unless italic em in headline).
4. **Rating color exception** — `--rating-great/good/meh/bad` tokens allowed ONLY in `score-ring.tsx`, `rating-badge.tsx`, `stats-rating-distribution.tsx`. Leak anywhere else = flag.
5. **Corners** — default 0px; buttons/badges 2px; portraits/avatars 50%. Flag: `rounded-sm/md/lg/xl/2xl/3xl`, `rounded-[Npx]` where N≠2, `rounded-full` on non-avatar.
6. **Shadows** — none on editorial cards. Exceptions documented. Flag: `shadow-sm/md/lg/xl/2xl`, `shadow-[0_*_*_*]` drop/glow, `hover:shadow-*`.
7. **Borders** — canonical is `1px solid var(--rule)`; left-accent `2px solid var(--brand)` on list rows. Flag: `border-2`, `border-border` (legacy token), absent borders where canonical expects them.
8. **Backgrounds & gradients** — `--bg/bg-2/panel/panel-2` for surfaces. Editorial uses gradient scrims (linear) intentionally in hero backdrops; flag `bg-gradient-*` elsewhere. Flag `bg-surface-raised` (legacy) or `bg-surface-secondary`.
9. **Icons** — Lucide only at consistent sizes (h-3.5 / h-4 / h-5). Flag: emoji in component code (exceptions: rating-badge star where explicitly scoped), inconsistent sizes, old glyphs (Sparkles with glow wrappers, gold zaps).
10. **Eyebrow + section-head format** — canonical `/NN/ LABEL` structure with brand-ink num + optional brand mark. Flag: missing eyebrow on major section head, plain text H2 without eyebrow, colored-chip icon wrappers (old SectionHeader variant).
11. **Interactive states** — hover: border/text transitions only, no glow shadow. Focus: `:focus-visible` outline uses `--brand`. Flag: `hover:shadow-*`, `focus:shadow-*`, `focus:border-accent-*` with retired tokens, missing focus-visible on interactive elements.
12. **Motion** — transitions match canonical durations (0.15/0.2/0.3s). Animations reference `globals.css` keyframes (fadeIn/fadeUp/fadeSlideUp/shimmer/pulse). Flag: arbitrary `duration-{N}ms` where N not canonical, custom keyframes not in globals.css, `hover:scale-*` outside poster hover convention.

### Agent delegation (parallel grid)

Split the 162 files into 5 slices (per file-count + domain affinity so each agent has roughly equal load and coherent context):

- **Slice A (~33 files):** home + title routes + layout chrome. Files: `app/page.tsx`, `app/title/[id]/**`, `app/layout.tsx`, `components/layout/**`, `components/title/**`
- **Slice B (~35 files):** all media components in `components/media/**` (44 files sub-divided if too heavy, otherwise in one slice)
- **Slice C (~28 files):** stats + YIR — `components/stats/**`, `components/stats/year/**`, `app/stats/**`, `app/stats/year/**`
- **Slice D (~36 files):** search + watchlist + library + calendar + anime-calendar + platforms — `app/{search,watchlist,calendar,anime-calendar,platforms}/**`, `app/library/**` (if exists)
- **Slice E (~30 files):** mood + vote + convince + settings + person + UI primitives + shared chrome + globals.css + opengraph-image generators + context providers — everything remaining

Each slice → one Explore agent. Each agent runs ALL 12 check categories against its full slice. Agents read each file in FULL (no spot-reading), cross-reference the canonical spec, and report findings as a table:

```
| File | Line | Category | Severity | Current | Canonical | Notes |
```

Severity: **P0 / P1 / P2 / info**
- P0 = primary UX / load-bearing violation (hero, nav, page headers, primary CTAs)
- P1 = component-level style drift (old rounded-2xl cards, glows, wrong type weights)
- P2 = nit (stale token name in comment, minor spacing drift)
- info = already-resolved-on-branch (flag, don't count as dirty)

### Phase 3 — Peer review

After all 5 slices report, spawn ONE `feature-dev:code-reviewer` agent. Feed it:
- The canonical spec
- The full combined grid
- 5 randomly-sampled files (one per slice)

Ask it: "Did we miss anything? Sample-spot-check the grid findings against the file contents. Flag false positives and genuine gaps."

Output: a review addendum that either confirms or corrects the grid.

### Phase 4 — Final output

Three artifacts land in `docs/redesign/`:

1. **`canonical-spec.md`** — Phase 1 extraction verbatim (tokens, type ramp, spacing, corners, shadows, component patterns, motion, responsive). Single source of truth going forward.
2. **`cohesion-audit-v2.md`** — the grid (files × 12 categories) with severity cells, peer-review notes, and a diff vs round 1 (what round 1 missed).
3. **`remediation-tiers.md`** — P0/P1/P2 groupings with estimated scope per tier. You pick what to tackle and what branch.

### Phase 5 — Your call

No code changes during audit. After review, you direct:
- Which tier to tackle first
- Which branch to land it on
- Whether to bring back the reverted editorial commits from `redesign/extras-pages` as a pre-requisite

---

## Critical files to deeply read during audit

Among the 162-file inventory, these hotspots warrant extra scrutiny (largest + most-touched):

- `app/page.tsx` (305L) — home orchestrator
- `app/title/[id]/page.tsx` (271L) — title orchestrator
- `app/person/[id]/page.tsx` (348L) — the surface that never got editorial pass; expect highest finding density
- `app/mood/mood-client.tsx` (588L) — largest single client; recently redesigned but long enough to hide debt
- `components/stats/year/yir-slideshow.tsx` (412L) — my own recent build; suspect shadow/corner debt
- `components/media/because-you-watched.tsx` (242L), `hero-banner.tsx` (237L), `leaderboard-row.tsx` (179L), `card-actions-overlay.tsx` (196L)
- `components/title/title-info.tsx` (291L)
- `app/settings/**` (5 files, ~817L total) — explicitly deferred in round 1
- `components/stats/stats-heatmap.tsx` (189L), `stats-radar.tsx` (239L)
- `app/search/search-*.tsx` (3 files, ~733L total) — CRITICAL surface, editorial redesign reverted

## Reusable utilities found during Phase 1

- `src/components/ui/eyebrow.tsx` (34L) — proper Eyebrow primitive (created in Phase 2 of rehaul). Audit should flag places that hand-rolled eyebrow markup instead of using this.
- `src/components/ui/section-head.tsx` (75L) — canonical SectionHead primitive (handoff-spec-compliant).
- `src/components/media/section-header.tsx` (49L) — older SectionHeader variant I partially updated. Audit should check every caller and flag calls that should migrate to the canonical section-head.

## Verification

After the 3 audit artifacts land in `docs/redesign/`:
1. Visually spot-check 3 P0 findings — open the file at the reported line and confirm the violation is real.
2. Run `grep -rE "rounded-(sm|md|lg|xl|2xl|3xl|full)" src/ | wc -l` and compare to audit's reported corner-violation count.
3. Run `grep -rE "shadow-(sm|md|lg|xl|\[)" src/ | wc -l` similarly for shadows.
4. Open one file flagged as "already-resolved-on-branch" and confirm the branch version has the fix.
5. Ask Dina: "Does the grid align with what you've been seeing in the app?" — ground the output against lived use.

No code changes, no deploys, no branches created during audit. Just a durable, peer-reviewed delta report.

---

## Estimated scope & agents used

- **Phase 1 (done):** 2 Explore agents — canonical spec + inventory ✓
- **Phase 2 (grid audit):** 5 Explore agents in parallel, one slice each
- **Phase 3 (peer review):** 1 feature-dev:code-reviewer agent
- **Phase 4 (docs):** Write 3 markdown files under `docs/redesign/`
- **Total context cost:** ~8 agent runs, manageable in one session

No human-hours estimate (per feedback_time_estimates memory). Session-count: this audit fits in one focused session if agents run cleanly.
