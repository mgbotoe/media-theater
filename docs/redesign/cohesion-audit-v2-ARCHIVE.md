# CineVault Design Cohesion Audit — V2

**Audited against:** `docs/redesign/canonical-spec.md` (ground truth extracted from handoff bundle).
**Branch state:** `master` @ `32345c1`.
**Methodology:** 5 parallel Explore agents, each reading its file slice end-to-end (no spot-reading) and running 12 check categories per file.

Round 1 (`cohesion-audit-2026-04-19.md`) found ~45 issues. **V2 found ~142** — ~3× the surface, because V2 checked full files against a concrete spec instead of keyword-searching for tokens. Diff at bottom.

---

## Grid summary

| Slice | Files | P0 | P1 | P2 | Info |
|-------|-------|----|----|----|------|
| A — Home + Title + Layout chrome | 18 | 3 | 8 | 2 | 2 |
| B — Media components (44 files) | 44 | 2 | 8 | 22 | 2 |
| C — Stats + YIR | 29 | 0 | 22 | 7 | 1 |
| D — Search / Watchlist / Calendar / Platforms | 24 | 7 | 23 | 2 | 2 |
| E — Mood / Vote / Settings / Person / UI / CSS / Error | 40 | 1 | 27 | 0 | 4 |
| **Total** | **155** | **13** | **88** | **33** | **11** |

**Estimated remediation surface: ~18–22 files with substantive rewrites, plus 60+ token/class-level surgical edits across the rest.**

---

## P0 findings (13 — primary UX, fix first)

Load-bearing UI where the canonical vs production delta is immediately visible.

| File | Line | Issue | Fix |
|------|------|-------|-----|
| **`src/app/person/[id]/page.tsx`** | 171 | Portrait uses `rounded-2xl border-2 shadow-[0_16px_56px...,0_0_30px_var(--brand)]` | `50%` corners (avatar), `1px solid var(--rule)`, no shadow. Full editorial rebuild needed. |
| **`src/app/search/search-client.tsx`** | 155 | OLD glass input: `rounded-2xl backdrop-blur-[24px] bg-[var(--glass-bg)] focus:shadow-[0_0_20px_var(--brand)]` | Canonical search input: transparent bg, 64px Fraunces, `--ink-whisper` italic placeholder, no glow |
| **`src/app/search/search-cards.tsx`** | 20, 50 | Featured card `rounded-2xl` + `shadow-[0_16px_48px_rgba(0,0,0,0.6)]` | `0px` corners, no drop shadow |
| **`src/app/search/search-cards.tsx`** | 76 | Action button `shadow-[0_4px_16px_var(--accent-red-glow)]` | Remove glow, use `.btn-primary` pattern |
| **`src/components/layout/mobile-nav.tsx`** | 116, 136 | Active nav dot `shadow-[0_0_6px_var(--brand)]` — brand glow on primary chrome | No glow; brand underline is the active indicator per canonical `.nav-link::after` |
| **`src/components/media/hero-banner.tsx`** | 164 | H1 line-height `0.95` | Canonical `0.9` on homepage hero |
| **`src/app/calendar/calendar-content.tsx`** | 128 | `focus:border-accent-teal` on filter select | `focus:border-brand` — teal reserved for `--live` only |
| **`src/app/calendar/calendar-episode-card.tsx`** | 52 | Episode card `rounded-xl hover:shadow-lg` | `0px`, no shadow |
| **`src/app/platforms/[slug]/platform-hero.tsx`** | 80 | Platform logo box `rounded-2xl border border-border shadow-lg` | `0px`, `border-rule`, no shadow |
| **`src/app/platforms/[slug]/platform-hero.tsx`** | 108 | Surprise Me button `rounded-xl hover:shadow-[0_0_16px_var(--brand)]` | `2px`, no glow |
| **`src/app/title/[id]/error.tsx`** | 15 | `text-accent-red` on error icon | Verify token scoping — red acceptable for destructive/error, but audit canonical rule |
| **`src/components/ui/card.tsx`** | 8 | Primitive uses `rounded-sm` (4px); canonical default for cards = **`0px`** | Change default to none; ripples into every `<Card>` caller |

---

## P1 findings (88 — component-level style drift)

Grouped by violation family so fixes can batch.

### 1. Corners drift (38 occurrences)

Canonical: **0px default**, 2px for buttons/badges/filters, 50% for avatars. Tailwind `rounded-sm` = 4px, `rounded-md` = 6px, `rounded-lg` = 8px, `rounded-xl` = 12px, `rounded-2xl` = 16px, `rounded-3xl` = 24px.

| File | Line | Current | Fix |
|------|------|---------|-----|
| `src/components/ui/card.tsx` | 8 | `rounded-sm` | `0px` (no radius) |
| `src/components/ui/button.tsx` | 20 | `rounded-sm` | `rounded-[2px]` |
| `src/components/ui/badge.tsx` | 18 | `rounded-sm` | `rounded-[2px]` |
| `src/components/layout/scroll-to-top.tsx` | 23 | `rounded-full` | Non-avatar — use `0px` or `2px` |
| `src/components/layout/nav-bar.tsx` | 88 | `rounded-sm` | `rounded-[2px]` (button) |
| `src/components/layout/mobile-nav.tsx` | 67 | `rounded-t-sm` | `rounded-t-[2px]` |
| `src/components/title/title-external-links.tsx` | 50 | `rounded-full` | `2px` on pills |
| `src/components/title/tv-status-badge.tsx` | 14 | `rounded` (4px default) | `rounded-[2px]` |
| `src/app/title/[id]/loading.tsx` | 13, 31 | `rounded-lg` skeleton | `0px` (match card canonical) |
| `src/components/media/anime-badge.tsx` | 8 | `rounded-[4px]` | `rounded-[2px]` |
| `src/components/media/arc-progress-bar.tsx` | 61 | `rounded-full` progress bar | `0px` or `2px` |
| `src/components/media/expanding-row.tsx` | 32 | `rounded-[14px]` | `0px` |
| `src/components/media/home-card-row.tsx` | 60 | `rounded-[10px]` | `0px` |
| `src/components/media/home-card-row.tsx` | 92 | `rounded-full` media badge | `2px` |
| `src/components/media/leaderboard-row.tsx` | 48 | `rounded-2xl` hero | `0px` |
| `src/components/media/leaderboard-row.tsx` | 82 | `rounded-lg` runner cards | `0px` |
| `src/components/media/mood-picks.tsx` | 52 | `rounded-full rounded-full` (duplicate) | `2px` — fix duplicate typo |
| `src/components/media/new-badge.tsx` | 11 | `rounded-full` | `2px` |
| `src/components/media/pick-back-up-row.tsx` | 75, 78, 134 | `rounded-[10px]` | `0px` |
| `src/components/media/poster-fallback.tsx` | 14 | `rounded-lg` | `0px` |
| `src/components/media/recently-watched.tsx` | 103 | `rounded-[10px]` | `0px` |
| `src/components/media/spotlight-grid.tsx` | 39 | `rounded-xl` | `0px` |
| `src/components/media/tilt-poster-row.tsx` | 69 | `rounded-xl` | `0px` |
| `src/components/media/trailer-embed.tsx` | 85 | `rounded-xl` | `0px` on video container |
| `src/components/media/trakt-progress-bar.tsx` | 33, 47, 68 | `rounded-full` | `0px` on progress |
| `src/components/media/tv-card-row.tsx` | 64 | `rounded-[10px]` | `0px` |
| `src/components/media/tv-progress.tsx` | 36, 47, 68 | `rounded-lg` | `0px` / `2px` |
| `src/components/media/watch-providers.tsx` | 37 | `rounded-xl` | `2px` on provider buttons |
| `src/components/stats/stats-directors.tsx` | 47 | `rounded-2xl` portrait | `50%` circle |
| `src/components/stats/stats-genres.tsx` | 32 | `rounded-2xl` | `0px` |
| `src/components/stats/stats-media-split.tsx` | 77, 87 | `rounded-2xl` | `0px` |
| `src/components/stats/stats-patterns.tsx` | 50 | `rounded-2xl` | `0px` |
| `src/components/stats/stats-year-links.tsx` | 31 | `rounded-xl` | `0px` |
| `src/components/stats/year/yir-personality.tsx` | 46 | `rounded-3xl` | `0px` |
| `src/components/stats/year/yir-personality.tsx` | 97 | `rounded-2xl` | `0px` |
| `src/components/stats/year/yir-share-card.tsx` | 27 | `rounded-3xl` | `0px` |
| `src/components/stats/year/yir-watch-reveal.tsx` | 60 | `rounded-2xl` | `0px` |
| `src/components/vote/convince-card.tsx` | 24 | `rounded-2xl` | `0px` |
| `src/components/vote/convince-card.tsx` | 55 | `rounded-lg` image | `0px` |
| `src/components/vote/convince-button.tsx` | 54, 67 | `rounded-full` × 2 | `2px` |
| `src/components/vote/vote-results.tsx` | 34 | `rounded-xl` | `0px` |
| `src/components/vote/voter-form.tsx` | 83, 90 | `rounded-lg` input + button | `2px` |
| `src/app/person/[id]/expandable-bio.tsx` | 15 | `rounded-2xl` | `0px` |
| `src/app/person/[id]/person-filmography.tsx` | 75, 89, 112 | `rounded-lg` filter/sort | `2px` |
| `src/app/person/[id]/person-filmography.tsx` | 161 | `rounded-xl` credit card | `0px` |
| `src/app/settings/dismissed-shows.tsx` | 59, 87, 96 | `rounded-2xl/lg/rounded` | `0px` across |
| `src/app/settings/integration-status.tsx` | 57, 74 | `rounded-2xl/xl` | `0px` |
| `src/app/settings/sync-status.tsx` | 92, 106 | `rounded-2xl/xl` | `0px` |
| `src/app/settings/trakt-import.tsx` | 170, 176, 236 | `rounded-2xl/xl/2xl` | `0px` |
| `src/app/settings/data-export.tsx` | 116 | `rounded-2xl` | `0px` |
| `src/app/search/search-client.tsx` | 182, 200, 204 | `rounded-[10px]`, `rounded-2xl` skeleton | `2px` / `0px` |
| `src/app/search/search-cards.tsx` | 99, 117, 159, 177 | `rounded-xl/md` | `0px` / `2px` |
| `src/app/search/search-filters.tsx` | 155, 160 | `rounded-2xl` | `0px` |
| `src/app/calendar/anime-card.tsx` | 46, 87 | `rounded-xl` | `0px` |
| `src/app/anime-calendar/anime-card.tsx` | 87 | `rounded-xl` | `0px` |
| `src/app/calendar/anime-season-content.tsx` | 106, 118, 133, 142, 145, 157 | `rounded-xl` selects/tabs | `2px` |
| `src/app/platforms/[slug]/genre-chips.tsx` | 18 | `rounded-full` on non-avatar chip | `2px` |
| `src/app/mood/mood-client.tsx` | 396 | `rounded-sm` mood button | `0px` |

### 2. Shadows / glows (11 occurrences)

Canonical: NO shadows on editorial cards. Exceptions: live dot glow, hero vignette inset, poster hover brand-ring.

| File | Line | Current |
|------|------|---------|
| `src/components/layout/scroll-to-top.tsx` | 23 | `shadow-md` |
| `src/components/media/featured-pick.tsx` | 126 | `shadow-[0_4px_16px_var(--accent-red-glow)]` CTA |
| `src/components/media/leaderboard-row.tsx` | 77 | `[text-shadow:0_0_30px_rgba(224,146,46,0.3)]` |
| `src/components/media/tilt-poster-row.tsx` | 96 | `shadow-[0_2px_8px_var(--accent-red-glow)]` |
| `src/components/stats/stats-directors.tsx` | 47 | `hover:shadow-[0_0_24px_var(--brand)]` |
| `src/components/stats/stats-genres.tsx` | 32 | `hover:shadow-[0_16px_48px_rgba(0,0,0,0.5)]` |
| `src/components/stats/stats-top-watched.tsx` | 36 | `hover:shadow-[0_16px_48px...,0_0_20px_var(--brand)]` |
| `src/components/stats/year/yir-top-ten.tsx` | 45 | `hover:shadow-[0_16px_48px_rgba(0,0,0,0.5)]` |
| `src/components/stats/year/yir-watch-reveal.tsx` | 60 | `shadow-[0_20px_60px_rgba(0,0,0,0.6)]` |
| `src/components/vote/convince-card.tsx` | 26 | Conditional `shadow-[0_0_24px_rgba(139,92,246,0.2)]` (hard-coded purple) |
| `src/app/settings/trakt-import.tsx` | 207 | `shadow-[0_4px_16px_var(--accent-red-glow)]` on import button |
| `src/app/watchlist/page.tsx` | 28, 168 | Inline `boxShadow: "0 0 20px rgba(224,146,46,0.1)"` on icon container |
| `src/app/watchlist/watchlist-content.tsx` | 127-129 | `blur-[16px]` loading spinner glow |
| `src/app/search/search-filters.tsx` | 128, 234 | `shadow-[0_0_12px_var(--brand)]` on pill + focus |
| `src/app/platforms/[slug]/content-filter.tsx` | 26 | `shadow-[0_0_12px_var(--brand)]` glow |
| `src/components/stats/year/yir-slideshow.tsx` | 209, 291, 304, 349 | 4× drop shadows on slides — my own build has debt |

### 3. Colors — stale tokens, hard colors, `text-white` leak (22 occurrences)

| File | Line | Current | Fix |
|------|------|---------|-----|
| `src/components/media/backdrop-hero.tsx` | 28 | `bg-gradient-to-br from-brand/20 ... accent-red/20` | Token-only gradient, no `accent-red` |
| `src/components/media/card-actions-overlay.tsx` | 105 | `bg-accent-teal/20` | `bg-live/20` or panel |
| `src/components/media/cinematic-row.tsx` | 51, 58, 91 | `rgba(168,85,247,0.15)` hard purple | `var(--brand)` tint |
| `src/components/media/continue-watching-row.tsx` | 36 | `iconColor="purple"` legacy prop | Drop prop; Eyebrow primitive auto-styles |
| `src/components/media/diary-form.tsx` | 31 | `text-rating-great` on Check icon | Out of scoped exception — use `--live` or ink |
| `src/components/media/leaderboard-row.tsx` | 104 | Hard RGBA gold border/bg | Token-based |
| `src/components/stats/animated-bar.tsx` | 39 | `text-white` inside bar | `var(--ink)` or `var(--brand-ink)` — test contrast |
| `src/components/stats/stats-directors.tsx` | 60 | `text-white` count | `var(--ink)` |
| `src/components/stats/stats-genres.tsx` | 48, 51 | `text-white` on gradient | `var(--ink)` |
| `src/components/stats/stats-hidden-gems.tsx` | 64 | `text-white/80` | `var(--ink-2)` |
| `src/components/stats/stats-media-split.tsx` | 51, 62 | `text-white` % labels | `var(--ink)` |
| `src/components/stats/stats-media-split.tsx` | 65 | `var(--accent-teal)` | `var(--brand)` |
| `src/components/stats/stats-top-watched.tsx` | 51, 56 | `text-white` on overlay | `var(--ink)` |
| `src/components/stats/stats-trakt.tsx` | 73 | `var(--accent-red)` SectionLabel | `var(--brand)` |
| `src/app/stats/stats-profile.tsx` | 201 | `text-white` on brand button | `#0b0b0d` (canonical button text) |
| `src/app/stats/stats-profile.tsx` | 240, 243, 260, 266, 269, 277 | Passes `var(--accent-teal/red)` to subsections | `var(--brand)` — **root cause** for Slice C accent rot |
| `src/components/stats/year/yir-top-ten.tsx` | 66, 74, 77 | `text-white` × 3 on overlays | `var(--ink)` |
| `src/app/person/[id]/page.tsx` | 316, 324 | `text-accent-teal` TV badges | `--ink-faint` or `--brand-ink` (not live) |
| `src/app/person/[id]/person-filmography.tsx` | 185 | `font-bold text-accent-teal` | `font-medium` + `--brand-ink` |
| `src/app/calendar/calendar-content.tsx` | 190 | `bg-accent-teal/15` button | Decide `--live` vs `--brand` |
| `src/app/calendar/calendar-episode-card.tsx` | 93, 97 | `bg-accent-teal/20 text-accent-teal` countdown chip | `--live` if availability, else `--ink-dim` |
| `src/app/calendar/calendar-day-group.tsx` | 36 | `linear-gradient(90deg, var(--accent-teal), transparent)` | `--live` or `--rule` |
| `src/app/platforms/[slug]/platform-content.tsx` | 60, 75, 110, 126, 143 | `iconColor="purple/gold/red/teal"` legacy enum | Drop enum; use `--brand-ink` default |
| `src/app/watchlist/watchlist-content.tsx` | 184 | `iconColor="gold"` | Drop |
| `src/app/watchlist/watchlist-tracker.tsx` | 30 | `border-accent-red/20 bg-accent-red/5` | `--brand` family |
| `src/app/calendar/calendar-tabs.tsx` | 64 | `bg-brand text-background` | Verify `text-background` token exists |
| `src/app/search/search-filters.tsx` | 107, 128, 130 | `bg-surface-secondary`, `bg-surface-raised` | `--panel` / `--panel-2` |
| `src/components/layout/scroll-to-top.tsx` | 23 | `bg-surface/surface-raised`, `border-border` | `--panel` / `--rule` |
| `src/components/layout/theme-toggle.tsx` | 25 | `border-border`, `bg-surface-raised` | `--rule` / `--panel-2` |
| `src/app/person/[id]/expandable-bio.tsx` | 15 | `bg-surface-secondary` | `--panel` |

### 4. Borders (2 occurrences)

| File | Line | Current | Fix |
|------|------|---------|-----|
| `src/components/stats/stats-directors.tsx` | 47 | `border-2 border-border` | `1px solid var(--rule)` |
| `src/components/stats/stats-year-links.tsx` | 39 | `border-2` on progress pip | `1px solid var(--rule)` |

### 5. Typography (2 occurrences)

| File | Line | Current | Fix |
|------|------|---------|-----|
| `src/app/person/[id]/page.tsx` | 191 | `font-bold` on H1 serif | `font-medium` (Fraunces 500 is canonical; 700 breaks ramp) |
| `src/app/person/[id]/person-filmography.tsx` | 185 | `font-bold` on crew badge | `font-medium` |

### 6. Motion (1 occurrence)

| File | Line | Current | Fix |
|------|------|---------|-----|
| `src/components/title/title-hero.tsx` | 29 | `duration-[10s]` on hover scale | Canonical poster hover `0.3s`; 10s is ken-burns-like, flag whether intentional |

### 7. Icons + emoji (2 occurrences)

| File | Line | Current | Fix |
|------|------|---------|-----|
| `src/app/platforms/[slug]/platform-content.tsx` | 109 | `icon="✨"` emoji | Lucide icon |
| `src/app/watchlist/page.tsx` | 30, 170 | `<Bookmark>` icon still in header | Drop — replace with `/06/ THE WAITING ROOM` eyebrow |

---

## P2 (33 — nits, stale token names)

Concentrated in:
- Comment references to retired `--accent-purple`/`--accent-gold` (stats-radar.tsx, button.tsx)
- Minor corner drift like `rounded-full` on progress bars
- Backdrop-blur placed on day-pills (`src/app/calendar/calendar-day-pills.tsx:13`)
- `rounded-full rounded-full` duplicate class in mood-picks.tsx:52

Full list is inline in Slice A-E reports. Not repeating here for readability.

---

## Info / already-resolved (11)

- `src/components/media/arc-tracker.tsx`, `arc-edit-modal.tsx`, `arc-detail-panel.tsx`, `arc-progress-bar.tsx` — arc subsystem hard-coded purple already retired ✓
- `src/components/media/rating-badge.tsx` — scoped exception per ADR-001, rating hex map intentional ✓
- `src/components/ui/eyebrow.tsx`, `section-head.tsx` — canonical primitives, clean ✓
- `src/app/globals.css` lines 49-57, 123-130 — legacy `--accent-*` aliases intentional for Phase 1 compat ✓
- `src/components/stats/stats-radar.tsx` comment references retired purple — stale comment only ✓
- `src/components/ui/button.tsx` comment references retired purple — stale comment only ✓
- `redesign/extras-pages` branch has: `7589ff6` editorial search, `8a9e683` editorial watchlist, `f94b5ae` /library route — these resolve Slice D P0 search + watchlist findings when re-landed

---

## Root causes

Five systemic issues drive most of the findings:

1. **`stats-profile.tsx` passes stale accent tokens (`--accent-teal`, `--accent-red`) to all stats subsections.** Fixing this one orchestrator fixes ~10 flagged subsection findings.
2. **Settings suite was explicitly deferred.** 5 files, ~20 findings, all `rounded-2xl + bg-surface-secondary + font-bold` copy-paste. One batch-fix pass resolves all.
3. **Person detail never got editorial pass.** Biggest per-file debt: portrait corners/border, typography, stale teal, filmography card rounding + glow.
4. **Card primitive (`src/components/ui/card.tsx`) defaults to `rounded-sm`** — against canonical `0px` for cards. Every `<Card>` caller inherits the drift.
5. **Legacy `iconColor` prop** (`"gold"/"purple"/"red"/"teal"`) is still accepted by `HomeCardRow`/`SectionHeader` and used by multiple call sites. Even though `SectionHeader` visually ignores the prop now, the call sites still pass stale enum values — one more reason to remove the prop entirely.

---

## Diff vs Round 1 — what V2 caught that Round 1 missed

Round 1 → V2:

- **Round 1 flagged 116 `font-bold` occurrences.** V2 confirms most are in `font-mono` / `font-body` contexts where bold is fine; only ~2 `font-bold` on serif headings are actual violations. Round 1 over-counted.
- **Round 1 missed:** `rounded-sm` on UI primitives being non-canonical; `border-2` on stats-directors + stats-year-links; `text-white` on animated-bar:39 and stats-hidden-gems:64 and stats-profile:201; `bg-surface-raised`/`bg-surface-secondary` legacy tokens scattered across scroll-to-top, theme-toggle, expandable-bio, search-filters; `iconColor` legacy prop enum values persisted in continue-watching-row, platform-content, watchlist-content; conditional purple glow on convince-card with hard-coded `rgba(139,92,246,0.2)`; backdrop-blur placement on calendar-day-pills; duplicate `rounded-full rounded-full` typo in mood-picks.
- **Round 1 identified:** Search glass input, Watchlist Bookmark icon, Person portrait debt, `🏆` emoji in yir-personality, `rounded-2xl/3xl/xl` drift across YIR + stats, `var(--accent-red)` in stats-trakt:73, Calendar `accent-teal` focus, Platform hero corners — **all confirmed by V2**.
- **Round 1 falsely consolidated.** The "116 font-bold occurrences" category was not actually a cohesion issue — V2 refined to find the specific 2 that matter.
- **Round 1 depth:** ~45 findings. V2 depth: ~142 findings. V2 is 3× deeper primarily because of exhaustive end-to-end file reads + comparison against a concrete canonical spec with px values and token lists.

---

## How to use this

Next: `docs/redesign/remediation-tiers.md` groups these into P0/P1/P2 work bundles with estimated scope. Pick tiers to tackle and which branch they land on.

No code was written during this audit. All findings are delta reports against the canonical spec.
