# Remediation Tiers — Post V2 Audit

Organized so each tier is a committable unit of work with a clear scope. Refs cite `cohesion-audit-v2.md`.

---

## Tier 0 — Root-cause fixes (**do these FIRST**, small surface, cascading wins)

Six surgical edits that collapse ~30 downstream findings. Do this tier on any branch, possibly even in one commit.

| Fix | File | Impact |
|-----|------|--------|
| 1. **`stats-profile.tsx`** — replace `var(--accent-teal)` / `var(--accent-red)` passed to subsections with `var(--brand)` (or drop `accent` prop calls entirely — subsections already default to `--brand`). | `src/app/stats/stats-profile.tsx` lines ~201, 240, 243, 260, 266, 269, 277 | Resolves ~10 Slice C findings cascading through stats-decades / stats-genres / stats-directors / etc. |
| 2. **`src/components/ui/card.tsx`** — change default `rounded-sm` → no radius. Adjust the single line. | `src/components/ui/card.tsx` line 8 | Every `<Card>` caller silently adopts the canonical 0px. |
| 3. **`stats-trakt.tsx`** — `var(--accent-red)` → `var(--brand)`. | `src/components/stats/stats-trakt.tsx` line 73 | 1 line, kills last stale red in stats. |
| 4. **`src/components/ui/section-header.tsx`** — remove the `iconColor` prop entirely (already visually ignored). | `src/components/media/section-header.tsx` (note: this is the `media/section-header.tsx`, not `ui/section-head.tsx`) | Forces ~5 callers (continue-watching-row, platform-content, watchlist-content) to drop their legacy `"purple"/"gold"/"red"/"teal"` strings. |
| 5. **`src/components/stats/animated-bar.tsx`** — `text-white` → `var(--ink)` or `var(--brand-ink)` on line 39. Test contrast on ember-filled bars. | `src/components/stats/animated-bar.tsx` line 39 | Fixes readability on every chart using AnimatedBar. |
| 6. **`src/components/layout/mobile-nav.tsx`** — remove `shadow-[0_0_6px_var(--brand)]` on active dots lines 116, 136. Rely on canonical underline indicator. | `src/components/layout/mobile-nav.tsx` lines 116, 136 | Primary chrome no longer leaks brand glow. |

**Recommended branch:** `redesign/tier-0-root-causes` or folded into an existing branch. Single commit is fine.

---

## Tier 1 — P0 load-bearing rewrites

The 6 non-Tier-0 P0 findings cluster into three distinct rebuilds. Each belongs on its own branch.

### Tier 1.A — Search editorial redesign (re-land from `redesign/extras-pages`)
**Already built.** Commit `7589ff6` on branch `redesign/extras-pages` — editorial `/00/ THE INDEX`. Resolves:
- `search-client.tsx:155` glass input P0
- `search-cards.tsx:20, 50, 76, 99, 117, 159, 177` corners + shadows
- `search-filters.tsx:107, 128, 130, 155, 160, 234` corners, legacy tokens, focus glow
- Adds the PEOPLE section/director-jump-to that Dina flagged mid-session

**Action:** cherry-pick or re-merge commit from the branch to a new branch, then PR to master.

### Tier 1.B — Watchlist editorial redesign (re-land from `redesign/extras-pages`)
**Already built.** Commit `8a9e683` on `redesign/extras-pages` — editorial `/06/ THE WAITING ROOM`. Resolves:
- `watchlist/page.tsx:27, 30, 32, 37, 167, 168, 170` Bookmark icon, gold glow, rounded-2xl
- `watchlist-content.tsx:184` legacy `iconColor="gold"` prop

**Action:** same as Tier 1.A — cherry-pick or re-merge.

### Tier 1.C — Person detail editorial rebuild (NEW WORK)
Not on any branch. Per canonical spec `PersonDetail` in Extras.jsx. Largest single-file scope.
**Files touched:**
- `src/app/person/[id]/page.tsx` — portrait (50% circle + 1px rule, no glow), name typography (font-medium not bold), ledger stats block (IN YOUR VAULT / HOURS / FIRST SEEN / CATALOG %), filmography as numbered editorial list
- `src/app/person/[id]/expandable-bio.tsx` — panel card with 0px corners
- `src/app/person/[id]/person-filmography.tsx` — 0px poster cards, mono filter/sort pills, no hover glow
**Resolves P0s:** portrait corners/border/shadow, H1 typography. ~12 P1 findings also fold in.

**Recommended branch:** `redesign/person-detail`.

### Tier 1.D — Hero / Mobile-nav polish (small scope)
- `hero-banner.tsx:164` H1 line-height `0.95` → `0.9`
- `title-hero.tsx:29` hover duration `10s` — confirm intent (ken-burns might be intentional; canonical poster hover is 0.3s. Probably fine but flag for decision.)
- Mobile-nav brand-glow dot fix is in Tier 0.

**Action:** 2-line fix, fold into Tier 0.

### Tier 1.E — Calendar + Platform-hero load-bearing P0s
- `calendar-content.tsx:128` `focus:border-accent-teal` → `focus:border-brand`
- `calendar-episode-card.tsx:52` card `rounded-xl hover:shadow-lg` → `0px` no shadow
- `platform-hero.tsx:80, 108` corners + glow on logo box and Surprise Me button

**Recommended branch:** `redesign/catalog-polish` (also picks up Tier 2 calendar + platforms work).

---

## Tier 2 — P1 batch fixes (style-sweep branches)

Each branch = one systemic fix across many files. These should run after Tier 0 (which collapses root causes).

### Tier 2.A — Corner sweep
~38 occurrences of non-canonical `rounded-*`. Branch: `redesign/corners-sweep`. Grouped by category:
- **UI primitives (highest leverage):** button.tsx, badge.tsx — set canonical `rounded-[2px]`. Card done in Tier 0.
- **Layout chrome:** scroll-to-top, theme-toggle, nav-bar rounded-sm, mobile-nav rounded-t-sm — convert to canonical.
- **Title external links + TV status badge** — 2 files.
- **Media poster/grid cards:** home-card-row, recently-watched, tv-card-row, pick-back-up-row, expanding-row, spotlight-grid, tilt-poster-row, leaderboard-row, trailer-embed — all `rounded-[Npx]` or `rounded-xl/lg/2xl` → `0px`. ~10 files.
- **Media badges/bars:** anime-badge, new-badge, trakt-progress-bar, arc-progress-bar, mood-picks, trakt-progress-bar — non-avatar `rounded-full` → `2px` or `0px`. ~6 files.
- **Stats subsections:** stats-directors (2xl portrait), stats-genres (2xl), stats-media-split (2xl cards), stats-patterns (2xl), stats-year-links (xl). ~5 files.
- **YIR subsections:** yir-personality (3xl + 2xl), yir-share-card (3xl), yir-top-ten (xl), yir-watch-reveal (2xl). ~4 files.
- **Vote/Convince:** convince-card (2xl + lg), convince-button (full × 2), vote-results (xl), voter-form (lg × 2). 4 files.
- **Settings:** trakt-import (2xl × 3), integration-status (2xl + xl), sync-status (2xl + xl), data-export (2xl), dismissed-shows (2xl + lg + rounded). 5 files.
- **Catalog:** search-client, search-cards, search-filters, calendar-anime-card, anime-calendar-anime-card, calendar-anime-season-content, platforms-genre-chips. 7 files (but overlaps with Tier 1.A/B and Tier 1.E).

**Scope:** 40+ files, ~120 line-level changes. Mostly 1-char Tailwind class swaps.

### Tier 2.B — Shadow/glow sweep
~11 non-canonical shadows. Branch: `redesign/shadows-sweep`. Fix all in one pass:
- `featured-pick.tsx`, `leaderboard-row.tsx`, `tilt-poster-row.tsx`, `stats-directors.tsx`, `stats-genres.tsx`, `stats-top-watched.tsx`, `yir-top-ten.tsx`, `yir-watch-reveal.tsx`, `yir-slideshow.tsx` (my own debt), `convince-card.tsx` conditional purple glow, `trakt-import.tsx` import button glow, `watchlist/page.tsx` inline boxShadow, `watchlist-content.tsx` spinner glow, `search-filters.tsx` pill + focus glow, `content-filter.tsx` pill glow, `scroll-to-top.tsx` shadow-md.

**Scope:** ~15 files.

### Tier 2.C — Color/token sweep (the biggest)
~22 occurrences. Branch: `redesign/color-token-sweep`. Split sub-branches if needed:
- **text-white overlay family:** animated-bar, stats-directors, stats-genres, stats-hidden-gems, stats-media-split, stats-top-watched, yir-top-ten × 3, stats-profile. ~8 files.
- **Legacy `accent-teal` usage outside `--live` context:** card-actions-overlay, stats-media-split, person page (2), person-filmography, calendar-content, calendar-episode-card (2), calendar-day-group, calendar-tabs. ~10 files.
- **Legacy `bg-surface-raised / bg-surface-secondary`:** scroll-to-top, theme-toggle, expandable-bio, search-filters × 2. ~5 files.
- **Hard RGBA colors:** cinematic-row purple inset shadows (3 places), leaderboard-row gold badge, convince-card conditional purple glow.

**Scope:** 20-25 files.

### Tier 2.D — Settings editorial pass
Explicitly deferred. 5 files: `settings/page.tsx`, `integration-status.tsx`, `sync-status.tsx`, `trakt-import.tsx`, `data-export.tsx`, `dismissed-shows.tsx`. Systemic `rounded-2xl + bg-surface-secondary + font-bold` anti-pattern. All benefit from shared editorial treatment: `/NN/ SETTINGS` eyebrow, Fraunces `Settings.` title, panel cards with 0px + rule.

**Scope:** ~6 files, medium editorial work.

### Tier 2.E — Typography nits
2 P1 `font-bold` on serif headings:
- `person/[id]/page.tsx:191` — part of Tier 1.C rebuild
- `person-filmography.tsx:185` — also part of Tier 1.C

These fold into Tier 1.C. No separate tier needed.

---

## Tier 3 — P2 nits + comments

Batch into one small commit `redesign/nits-cleanup`:
- Stale `--accent-purple` references in comments: `stats-radar.tsx`, `button.tsx`
- Duplicate `rounded-full rounded-full` in `mood-picks.tsx:52`
- `calendar-day-pills.tsx:13` backdrop-blur placement (decide keep vs remove)
- `stats-hidden-gems.tsx:64` `text-white/80` → `--ink-2`
- Minor icon-size inconsistencies across badges

**Scope:** 10-15 lines across ~8 files.

---

## Tier 4 — Lucene cleanup + decisions

Open design questions, not just fixes:
- **`text-accent-teal` on TV type indicators** — canonical keeps `--live` for "watchable right now". TV-type-indicator is a MEDIA TYPE label, not availability. Recommendation: use `--ink-dim` or `--brand-ink` for TV/Movie type badges; reserve live teal for streamable. But this is a design call — confirm before batch-fix.
- **Legacy `iconColor` prop on `SectionHeader` (media version)** — should we delete the prop entirely (forcing callers to remove enum strings) or keep it as noop (ignoring it)? Clean delete is better but breaks 5+ call sites.
- **Ken-burns duration on `title-hero.tsx`** (`duration-[10s]`) — confirm intent. Canonical poster hover is 0.3s but this is a backdrop effect not a poster hover.
- **`text-background` class in `calendar-tabs.tsx:64`** — verify this Tailwind class actually resolves to `--background`. If not, fallback needed.

---

## Suggested execution order

1. **Tier 0 root-cause fixes** — one commit, resolves ~30 findings. *Low-risk, high-leverage.*
2. **Tier 1.A + 1.B re-land from branch** — cherry-pick search + watchlist editorial commits. *Already built; just needs your word.*
3. **Tier 1.C person detail rebuild** — new work, biggest single P0. *Scope: ~1 focused session.*
4. **Tier 2.A corner sweep** — largest batch, mechanical. *Can delegate to Builder agent after Tier 1 lands.*
5. **Tier 2.B shadow sweep** — mechanical.
6. **Tier 2.C color sweep** — mechanical but needs Tier 4 decisions first.
7. **Tier 2.D settings editorial pass** — focused editorial work.
8. **Tier 3 nits** — final sweep.
9. **Tier 1.E calendar + platform hero P0s** — can slot anywhere after Tier 0.

---

## Branch strategy recommendation

Given your explicit rule (branch pushes OK, master needs explicit word), and the size of the dirt:

- **New branches:** one per tier, off `master`. Don't stack — keeps PRs reviewable.
- **Exception:** Tier 0 can land first on master after your explicit word (it's a tiny, isolated, high-leverage set).
- **Tier 1.A + 1.B:** already on `redesign/extras-pages` — cleanest move is to cherry-pick just those two commits onto fresh `redesign/search-editorial` and `redesign/watchlist-editorial` branches. Merge each independently.

Your call on what to tackle, in what order.
