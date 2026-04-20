# CineVault Design Cohesion Audit — 2026-04-19

**State audited:** `master` @ `32345c1` (calendar sort fix + the full CineVault rehaul merged on 2026-04-18).
**Not included on master yet:** Search editorial redesign, Watchlist editorial redesign, `/library` route, banner-overlap fix — all on `redesign/extras-pages` branch only.

**Design system anchors** (reference):
- Fonts: Fraunces (display, `font-heading` or `font-serif`), Inter (body), JetBrains Mono (labels/eyebrows)
- Tokens: `--brand` (ember), `--brand-ink`, `--live` (signal-teal), ink ramp, `--rule`/`--panel`
- Editorial vocab: `/NN/ MONO EYEBROW` → Fraunces title with italic brand emphasis → `border-b border-rule` section breaks → rule-bordered panels, no default shadows
- Corners: `rounded-sm` default. Portrait circles for headshots are the only explicit exception.
- Rating colors (`--rating-great/good/meh/bad`) scoped ONLY to `score-ring.tsx`, `rating-badge.tsx`, `stats-rating-distribution.tsx`.

---

## Severity distribution

| Tier | Surfaces affected |
|------|-------------------|
| **CRITICAL** — primary UX still dashboard-style | `/search`, `/watchlist`, `/person/[id]` |
| **MAJOR** — style drift on load-bearing components | stats subsections (directors, genres, media-split, patterns, top-watched, trakt), YIR subsections (personality, top-ten, watch-reveal, share-card, slideshow), calendar cards, platforms `/[slug]`, settings, vote, convince, animated-bar |
| **MINOR** — nits, aliased tokens, code smell | emoji in YIR personality + rating-badge, stale token comments, `font-bold` debt (116 occurrences) |

---

## CRITICAL — primary UX

### `/person/[id]` — Person detail still dashboard

**Files:** `src/app/person/[id]/page.tsx`, `expandable-bio.tsx`, `person-filmography.tsx`

| Line | Issue | Current | Should be |
|---|---|---|---|
| page.tsx:171 | Portrait photo card | `rounded-2xl border-2 bg-surface-raised shadow-[0_16px_56px_rgba(...)]` | `rounded-sm border border-rule bg-panel`, drop shadow |
| page.tsx:191 | Heading weight | `font-bold` | `font-medium` (Fraunces serif carries weight) |
| page.tsx:298 | Filmography poster hover | `rounded-xl` + `group-hover:shadow-[...0_0_20px_var(--brand)]` | `rounded-sm border border-rule`, no glow |
| page.tsx:324 | TV role badge | `text-accent-teal` | `text-ink-faint` or semantic `text-live` only if meaning "currently airing" |
| expandable-bio.tsx:15 | Bio card | `rounded-2xl bg-surface-secondary` | `rounded-sm border border-rule bg-panel` |
| person-filmography.tsx:161 | Poster card | `rounded-xl hover:shadow-[0_14px_36px...]` | `rounded-sm border border-rule`, no hover glow |
| person-filmography.tsx:185 | TV badge | `font-bold text-accent-teal` | `font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint` |

**Summary:** needs a full editorial pass — mono eyebrow, Fraunces name, ledger-style stats (IN YOUR VAULT / HOURS / FIRST SEEN / CATALOG %), filmography as numbered editorial list. (See `Extras.jsx` `PersonDetail` in handoff for canonical layout.)

### `/search` — Old glass-input surface

**Files:** `src/app/search/search-client.tsx`, `search-cards.tsx`, `search-filters.tsx`

**Master has the OLD glass-search-input design.** Editorial redesign (`/00/ THE INDEX`) shipped on branch, reverted per your direction.

| Line | Issue |
|---|---|
| search-client.tsx:155 | Glass rounded-2xl input with `backdrop-blur-[24px]` + focus glow `shadow-[0_0_20px_var(--brand)]` |
| search-client.tsx:182, 200, 256, 267 | 4× `rounded-[10px]` pagination + "Surprise Me" buttons |
| search-cards.tsx:20, 50, 76, 99, 159 | 5× `rounded-xl/2xl` cards with heavy shadows and brand-red glow |
| search-cards.tsx:57, 81, 186 | `text-accent-teal` on TV type badge — leaks teal outside `--live` semantic |
| search-filters.tsx:160 | Filter panel `rounded-2xl` + `backdrop-blur` |

### `/watchlist` — Old Bookmark icon header

**File:** `src/app/watchlist/page.tsx`, `watchlist-content.tsx`

| Line | Issue |
|---|---|
| page.tsx:27, 167 | `rounded-xl bg-brand/10` icon container with glow shadow |
| page.tsx:32 | `font-heading text-2xl font-bold` title |
| page.tsx:37 | Empty state `rounded-2xl bg-accent-red/10` card |
| watchlist-content.tsx:184 | `iconColor={i === 0 ? "gold" : undefined}` — retired gold still passed |

Editorial "/06/ THE WAITING ROOM" shipped on branch, reverted.

---

## MAJOR — style drift on components

### Stats subsections

| File | Line | Issue |
|---|---|---|
| stats-directors.tsx | 47 | Portrait card `rounded-2xl` |
| stats-directors.tsx | 60 | `text-white` count badge |
| stats-genres.tsx | 32 | `rounded-2xl` + `shadow-[0_16px_48px_rgba(0,0,0,0.5)]` |
| stats-genres.tsx | 48, 51 | `text-white` headings on dark gradient |
| stats-media-split.tsx | 77, 87 | `rounded-2xl` stat cards |
| stats-media-split.tsx | 51, 62 | `text-white` % labels in animated bars |
| stats-patterns.tsx | 50 | `rounded-2xl` pattern card (despite shared GlassCard being updated) |
| stats-top-watched.tsx | 36 | `shadow-[0_16px_48px...,0_0_20px_var(--brand)]` |
| stats-top-watched.tsx | 51, 56 | `text-white` on poster gradient |
| stats-trakt.tsx | 73 | `var(--accent-red)` eyebrow color — retired token |
| animated-bar.tsx | 39 | `text-white` inside bar — **readability risk on ember bg**, test contrast |

**Accent prop default audit:**
- stats-media-split has no default (callers pass `var(--brand)` but should default)
- stats-trakt uses hard `var(--accent-red)` — change to `var(--brand)`

### YIR subsections

| File | Line | Issue |
|---|---|---|
| yir-share-card.tsx | 27 | `rounded-3xl` card |
| yir-personality.tsx | 46 | `rounded-3xl` AI review card |
| yir-personality.tsx | 88 | `🏆` emoji in superlatives |
| yir-personality.tsx | 97 | `rounded-2xl` prediction card |
| yir-top-ten.tsx | 45 | `shadow-[0_16px_48px_rgba(0,0,0,0.5)]` |
| yir-top-ten.tsx | 66, 74, 77 | `text-white` on black-gradient overlays |
| yir-watch-reveal.tsx | 60 | `rounded-2xl shadow-[0_20px_60px_rgba(0,0,0,0.6)]` |
| yir-slideshow.tsx | 209, 291, 304, 349 | 4× heavy drop shadows — my slideshow build is not editorial-clean |

### Calendar subsystem

| File | Line | Issue |
|---|---|---|
| anime-card.tsx | 87 | `rounded-xl` + `hover:shadow-lg` |
| calendar-episode-card.tsx | 52 | `rounded-xl` + `hover:shadow-lg` |
| calendar-content.tsx | 128 | `rounded-lg focus:border-accent-teal` filter select |

### Platforms `/[slug]`

| File | Line | Issue |
|---|---|---|
| platform-hero.tsx | 80 | `rounded-2xl` + `shadow-lg` logo container |
| platform-hero.tsx | 108 | `rounded-xl` + `hover:shadow-[0_0_16px_var(--brand)]` badge button |

### Settings — explicitly deferred

| File | Line | Issue |
|---|---|---|
| data-export.tsx | 116 | `rounded-2xl` section card |
| dismissed-shows.tsx | 59 | `rounded-2xl` section card |
| integration-status.tsx | 57 | `rounded-2xl` section card |
| sync-status.tsx | 92, 113-137 | `rounded-2xl` + `font-bold` × 5 stat labels |
| trakt-import.tsx | 170, 236 | `rounded-2xl` containers |
| trakt-import.tsx | 207 | Import CTA `shadow-[0_4px_16px_var(--accent-red-glow)]` + hover glow |
| page.tsx | 26 | `font-bold` page title |

### Vote + Convince

| File | Line | Issue |
|---|---|---|
| convince-card.tsx | 24 | `rounded-2xl` + conditional `shadow-[0_0_24px_rgba(139,92,246,0.2)]` |
| convince-card.tsx | 55 | Image `rounded-lg` |
| convince-button.tsx | 54, 67 | `rounded-full` × 2 |
| vote-results.tsx | 34 | `rounded-xl` result card |
| voter-form.tsx | 83, 90 | Form inputs `rounded-lg`; `focus:border-brand/40` should be full brand |

---

## MINOR — nits + code smell

- **Emoji in editorial surfaces:** `🏆` in `yir-personality.tsx:88`, `✨` in `platforms/[slug]/platform-content.tsx`, `⭐` as fallback in `rating-badge.tsx:49`. Rating-badge is scoped exception; others should go.
- **Stale token comments:** `stats-radar.tsx` and `button.tsx` reference retired `--accent-purple` by name in doc comments. Aliased in globals.css so visually OK, but naming is stale.
- **`font-bold` debt:** 116 occurrences across the app. Old dashboard default. Fraunces at size already carries weight — editorial spec wants `font-medium`. Exceptions: button text, specific CTAs where bold is semantically load-bearing.
- **Mobile nav labels:** current 5 items (Home / Search / Calendar / Mood / More) don't match design spec (Home / Find / Shelf / Seen / Stats). Functional superset; naming mismatch only.

---

## What's on the branch (already fixed, not yet merged)

`redesign/extras-pages` @ `6c425d0` contains only the banner-overlap fix. Earlier reverted commits that had the fixes:
- `7589ff6` editorial Search (`/00/ THE INDEX`)
- `8a9e683` editorial Watchlist (`/06/ THE WAITING ROOM`)
- `f94b5ae` `/library` net-new editorial route

These resolved the Search + Watchlist CRITICAL findings above. Person detail was never touched (planned but not started).

---

## Remediation tiering

**P0 — CRITICAL surfaces, primary UX:**
1. `/person/[id]` — full editorial rebuild (no prior work; biggest gap)
2. `/search` — re-apply the reverted editorial redesign (on branch, needs your approval to re-land)
3. `/watchlist` — same, re-apply reverted redesign

**P1 — MAJOR style sweeps:**
4. Stats subsections — `rounded-2xl` → `rounded-sm`, drop heavy shadows, `text-white` → `text-brand-ink`, replace `var(--accent-red)` default in `stats-trakt.tsx`
5. YIR subsections — same as stats + remove `🏆` emoji + `rounded-3xl` → `rounded-sm`
6. Calendar cards + platforms/[slug] hero + settings — corner + shadow + `font-bold` sweep
7. Vote/Convince — `rounded-full/xl` → `rounded-sm`, drop conditional glow

**P2 — nits:**
8. `font-bold` → `font-medium` sweep (116 occurrences)
9. Mobile nav label alignment (Find/Shelf/Seen)
10. Stale token comment cleanup

No code changes in this audit. Awaiting direction on what to tackle first.
