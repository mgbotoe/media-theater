# CineVault Redesign — Canonical Reference

This is the single source of truth for CineVault's design system. It consolidates the token spec, component patterns, and cross-file conventions extracted from the handoff bundle (`C:\Workspace\agents\dev-agent\.tmp\cinevault-handoff\`, 2026-04-19). When code drifts from this doc, this doc wins. The 162-file cohesion audit is archived at `cohesion-audit-v2-ARCHIVE.md` (historical inventory). Active remediation work lives in `roadmap.md`.

---

## Tokens

### Ink ramp (warm-neutral)

| Token | Value | Purpose |
|-------|-------|---------|
| `--bg` | `#0b0b0d` | Page background (deep noir) |
| `--bg-2` | `#0f0f12` | Secondary bg |
| `--panel` | `#141418` | Card/panel bg |
| `--panel-2` | `#1a1a20` | Panel hover state |
| `--ink` | `#edeae4` | Primary text (warm white) |
| `--ink-2` | `#cfcbc3` | Secondary text |
| `--ink-dim` | `#8e8a82` | Tertiary/label text |
| `--ink-faint` | `#5a5852` | Meta/number text |
| `--ink-whisper` | `#38363230` | Nearly invisible (placeholders) |
| `--rule` | `#26262c` | Borders, dividers |
| `--rule-2` | `#1d1d22` | Subtle inner borders |

### Brand ember

| Token | Value | Use |
|-------|-------|-----|
| `--brand` | `oklch(0.62 0.17 30)` | CTA buttons, wordmark em, active underlines, section marks, progress bars |
| `--brand-ink` | `oklch(0.78 0.12 35)` | Softened brand for text (eyebrow nums, score numbers, italic emphasis) |
| `--brand-dim` | `oklch(0.42 0.1 30)` | Darkened brand for hover/inactive |

### Live signal

| Token | Value | Use |
|-------|-------|-----|
| `--live` | `oklch(0.78 0.1 190)` | ONLY streamable indicators, pulsing dots, live badges — never leaked |

### Type families

| Token | Value |
|-------|-------|
| `--serif` | `Fraunces, Canela, Georgia, serif` |
| `--sans` | `Inter, system-ui, sans-serif` |
| `--mono` | `JetBrains Mono, ui-monospace, monospace` |

### CSS token reference

```css
:root {
  --bg: #0b0b0d;
  --panel: #141418;
  --ink: #edeae4;
  --ink-dim: #8e8a82;
  --ink-faint: #5a5852;
  --brand: oklch(0.62 0.17 30);
  --brand-ink: oklch(0.78 0.12 35);
  --rule: #26262c;
  --serif: 'Fraunces', Georgia, serif;
  --sans: 'Inter', system-ui, sans-serif;
  --mono: 'JetBrains Mono', ui-monospace, monospace;
}
```

---

## Typography

### Display

- Hero title (homepage): `clamp(64px, 8vw, 112px)` · LH `0.9` · LS `-0.035em` · serif 500
- Title-detail hero: `clamp(56px, 9vw, 120px)` · LH `0.88` · LS `-0.035em` · serif 500
- Stats big number: `clamp(120px, 18vw, 240px)` · LH `0.85` · LS `-0.04em` · serif 500
- YIR year: `clamp(180px, 24vw, 360px)` · LH `0.85` · LS `-0.04em`
- YIR huge stat: `clamp(140px, 18vw, 260px)` · LH `0.9` · LS `-0.04em`
- Person name: `clamp(80px, 10vw, 140px)` · LH `0.9` · LS `-0.03em` · serif 500

### Section head

- h2: `44px` · LH `1` · LS `-0.02em` · serif 500
- Num (big serif index): `72px` · LH `0.85` · LS `-0.03em` · serif 500 · color `--ink-faint`

### Body

- Default: `15px` · LH `1.55` · Inter
- Search/tagline italic: `22px` · LH `1.4` · serif italic
- Synopsis: `24px` · serif italic
- Person bio: `20px` · LH `1.55` · serif italic
- Cast role: `13px` · serif italic
- Poster title: `15px` · LH `1.2` · sans

### Eyebrow / mono labels

- Eyebrow: `11px` · tracking `0.2em` · uppercase · mono · `--ink-dim`
  - `.num` span: `--brand-ink`
  - `.mark` span: `--brand` (a ● character)
- Mono (generic): `11px` · tracking `0.14em` · uppercase · mono
- Small mono (subscripts, poster sub): `10px` · tracking `0.12em`
- Footer h4: `10px` · tracking `0.2em` · uppercase · mono · `--ink-faint`
- Genre badge: `10px` · tracking `0.14em` · uppercase · mono

### Card / poster

- Poster title: `15px` · LH `1.2`
- Search hit title: `28px` · 500
- Director name (stats): `26px` · serif 500
- Director row: `11px` mono (index) | `26px` serif (name) | `11px` mono (sig) | `28px` serif (count)
- Genre slice pct: `44px` · serif 500
- Genre slice label: `10px` · mono

---

## Spacing

Most-used values in declining frequency:

| Value | Context |
|-------|---------|
| `48px` | Container horizontal padding, section gaps, nav padding |
| `80px` | Section vertical spacing, grid gaps, hero padding |
| `60px` | Footer margin-top, secondary section spacing |
| `40px` | Card/row padding, moderate section gaps |
| `32px` | Mid-level spacing, stat blocks |
| `28px` | Hero margins |
| `24px` | Card interior, moderate gaps |
| `20px` | Small card padding, label spacing |
| `14px` | Row interior, grid gaps (tight) |
| `12px` | Button padding, tight gaps |
| `10px` | Minimal padding |

---

## Corners

| Value | Frequency | Elements |
|-------|-----------|----------|
| `0px` | **Default — most elements** | Cards, sections, panels, containers, poster art, hero cards, rows |
| `2px` | Interactive elements | Buttons, genre badges, video player controls, filter pills |
| `50%` | Portraits / avatars | Cast headshots, person detail photo, search jump avatars |
| `6px` | Rare | Only in frosted-blur / backdrop-filter contexts |

**Design principle:** near-zero radius drives noir editorial severity. NOT `rounded-sm` (which is `4px` in Tailwind) — canonical is zero. Only circles (50%) for portraits and minimal 2px for interactive elements.

---

## Shadows

**Philosophy:** NO drop shadows on editorial cards. No glow on brand. All shadows are structural vignettes and inset effects.

| Shadow | Where |
|--------|-------|
| `0 20px 40px -10px rgba(0,0,0,0.6), 0 0 0 1px var(--brand)` | Poster hover — brand ring + dark drop |
| `inset 0 0 220px 40px rgba(0,0,0,0.85)` | Hero vignette (`.hero-vignette`) |
| `0 0 10px var(--live)` | Live dot glow (`.now-dot`), live availability indicator |
| `0 0 6px var(--live)` | Small availability dot glow |
| `0 30px 60px rgba(0,0,0,0.6)` | YIR mosaic poster floating effect |
| `0 0 10px var(--brand)` | DNA bar fill glow (stats page) |

No shadows on: base cards, buttons, panels, rows, headers, inputs. Only accent glows on brand and live elements.

---

## Color Usage Rules

### `--brand` (ember) appears on

- CTA `.btn-primary` background
- Wordmark em: `Cine<em>Vault</em>`
- Nav link active underline
- Eyebrow `.mark` character (●)
- Section head rule underline (`.td-underline`)
- Director bars fill (stats, person page)
- DNA bars (stats)
- Genre slice backgrounds as tints: `color-mix(in oklch, var(--brand) 30%, var(--bg))`
- YIR decade bars gradient
- Border highlights on hover (e.g. `.plat-card:hover`)

### `--brand-ink` (softened) appears on

- Eyebrow numbers `.eyebrow .num`
- Stat values (`.hero-stat-val.brand`)
- Score numbers in poster sub (`.poster-sub`)
- Director count (stats)
- Genre slice pct (stats)
- Search hit number (large)
- Person bio (secondary emphasis)
- Watchlist / Library stat numbers
- YIR subyear, genre rows

### `--live` (teal) appears on — and NOWHERE ELSE

- Pulsing dot indicator (`.now-dot`)
- "Streaming" stat label color
- Live availability badges (`.td-avail-row .dot`)
- YIR pip fill (progress bar)
- YIR navigation on hover

**No leak outside availability/live context.**

### Rating colors

Not defined as CSS vars in canonical CSS — the handoff uses `--brand-ink` for score numbers. Production app keeps rating colors as a scoped exception only in `score-ring.tsx`, `rating-badge.tsx`, `stats-rating-distribution.tsx`.

---

## Component Patterns

### 1. Page Head

**Used in:** Home, Watchlist, Library, Person, TitleDetail, Search, Mood, Calendar, Platforms

Pattern: Numbered eyebrow + large serif H1 w/ italic brand accent + mono metadata + optional right-side stats block.

```css
.eyebrow { font-family: var(--mono); font-size: 11px; letter-spacing: 0.2em; color: var(--ink-dim); }
.eyebrow .num { color: var(--brand-ink); }
.eyebrow .mark { color: var(--brand); }
```

Eyebrow format:

```html
<div class="eyebrow">
  <span class="num">/NN/</span> LABEL
  [optional <span class="mark">●</span>]
</div>
```

- Indexed as `/01/ LABEL` or `/NN/ / LABEL`
- Numbered span always `--brand-ink`; mark always `--brand`

---

### 2. Title Card — Grid (Poster-first)

**Used in:** Home rows, Library grid, Discover rows

```css
.lib-grid { display: grid; grid-template-columns: repeat(6, 1fr); gap: 14px; }
.lib-card { cursor: pointer; animation: fadeIn 0.5s backwards; }
.lib-card-art { aspect-ratio: 2/3; background-size: cover; transition: transform 0.3s; }
.lib-card:hover .lib-card-art { transform: translateY(-4px); }
.lib-card-rating { position: absolute; bottom: 0; left: 0; right: 0; color: var(--brand-ink); }
```

Pattern: 6-column grid, 2:3 poster, rating overlay bottom-right, title + meta. Hover: lift 4px.

---

### 3. Title Card — Row

**Used in:** Watchlist tier lists, Library list view, Person filmography

```css
.wl-row {
  display: grid; grid-template-columns: 72px 1fr auto auto auto;
  gap: 24px; align-items: center;
  padding: 16px 20px; background: var(--panel); border-left: 2px solid var(--rule);
  transition: all 0.2s;
}
.wl-row:hover {
  background: var(--panel-2);
  border-left-color: var(--brand);
  padding-left: 30px;
}
.wl-row-poster { width: 72px; height: 108px; }
.wl-row-title { font-size: 24px; font-weight: 500; }
```

Pattern: Small poster (72×108) + body (title, meta, reason) + right KPIs (age, score) + CTA. Hover: bg lighten, left border brand, indent 10px.

---

### 4. Hero / Spotlight Card

Two subtypes:

**Subtype A — Identity (overlay):** Person pages. Portrait + info overlaid on backdrop.

**Subtype B — Artifact (backdrop + masthead):** Title pages. Backdrop-only hero; below hero is a `[220px_1fr]` poster | info grid. The poster IS the primary identifying asset.

```css
.hero { position: relative; height: clamp(620px, 88vh, 880px); }  /* identity */
.hero { aspect-ratio: 21/8; max-height: 420px; }                   /* artifact */
.hero-bg { position: absolute; inset: 0; filter: saturate(0.7) contrast(1.05); }
.hero-grade { position: absolute; inset: 0; background: radial-gradient(...); }
.hero-title { font-size: clamp(64px, 8vw, 112px); font-weight: 500; }
```

Artifact layout: hero 420px max backdrop + gradient + ember radial glow. Below hero (pulled up `-mt-16`): grid `[220px_1fr]` → info column holds narrative beats then utility rows (KPI ledger, actions, where-to-stream, external links).

Rejected: 3-col `[220_1fr_300]` right-rail variant — cramps buttons, squeezes KPI cells.

---

### 5. Section Head

**Used in:** Between rows on Home, TitleDetail, Person pages

```css
.section-head {
  display: grid; grid-template-columns: auto 1fr auto auto;
  gap: 24px; align-items: baseline;
  padding: 0 0 24px;
  border-bottom: 1px solid var(--rule);
}
.section-head .num { font-family: var(--serif); font-size: 72px; color: var(--ink-faint); font-weight: 500; }
.section-head h2  { font-family: var(--serif); font-size: 44px; font-weight: 500; }
.section-head h2 em { font-style: italic; color: var(--brand-ink); }
```

Pattern: Large faint number (72px serif) + h2 w/ italic brand accent + count label (mono, right).

Component usage:

```tsx
<SectionHead
  num={2}
  eyebrow="The Brief"
  title="What it's"
  titleItalic="about"
  count={titles.length}
  onSeeAll={handler}
/>
```

---

### 6. KPI / Stat Block

**Vertical (Hero):** mono label (10px, faint) + serif number (28px)
**Horizontal (Ledger):** mono label (9px, faint) + serif number (36px)

```css
.hero-stat-label { font-family: var(--mono); font-size: 10px; color: var(--ink-faint); }
.hero-stat-val   { font-family: var(--serif); font-size: 28px; font-weight: 500; }
.wl-stat-l { font-size: 9px; color: var(--ink-faint); }
.wl-stat-n { font-size: 36px; font-weight: 500; }
```

Full ledger pattern — `<label small mono> / <value large serif> / <sub small mono>`:

- Label: `9px`, `--ink-faint`, LS `0.25em`
- Value: `48px` serif 500, LH `1`
- Sub: `9px` mono, `--ink-dim`, LS `0.2em`

---

### 7. Buttons

Canonical variants (`src/components/ui/button.tsx`):

| Variant | Visual | When to use |
|---------|--------|-------------|
| `primary` | bg-brand, border-brand, text-background | Strongest CTA — one per section max |
| `ghost` | transparent, text-ink-dim, hover:border-rule | Low-hierarchy utility actions |
| `live` | border-live/40, bg-live/10, text-live | Actions on actively-available content (Sync, Refresh) |
| `danger-ghost` | transparent, text-ink-dim, hover:border-accent-red/40 | Destructive actions (Disconnect, Logout) |

Non-canonical (back-compat only, migrate when touching callers): `secondary`, `outline` → consolidate into `ghost`; `purple` → zero call sites, remove when confirmed safe.

```css
.btn {
  display: inline-flex; align-items: center; gap: 10px;
  padding: 12px 22px; border-radius: 2px;
  font-size: 13px; font-weight: 500;
  background: transparent; border: 1px solid var(--rule);
  transition: all 0.2s;
}
.btn-primary     { background: var(--brand); border-color: var(--brand); color: #0b0b0d; }
.btn-ghost       { border-color: transparent; color: var(--ink-dim); }
.btn-ghost:hover { color: var(--ink); border-color: var(--rule); }
.btn-live        { border-color: color-mix(in oklch, var(--live) 40%, transparent); background: color-mix(in oklch, var(--live) 10%, transparent); color: var(--live); }
.btn-live:hover  { border-color: var(--live); background: color-mix(in oklch, var(--live) 20%, transparent); }
.btn-danger-ghost:hover { border-color: color-mix(in oklch, var(--accent-red) 40%, transparent); color: var(--accent-red); }
```

Sizes: sm (h-8 px-3 12px), md (h-10 px-5 13px), lg (h-12 px-7 14px). All: 2px radius, 0.2s transition.

---

### 8. Filter Pills

```css
.lib-ctrl-group { display: flex; gap: 0; border: 1px solid var(--rule); }
.lib-ctrl {
  background: transparent; border: none; color: var(--ink-dim);
  padding: 8px 12px; font-size: 10px; border-right: 1px solid var(--rule);
}
.lib-ctrl.active { background: var(--brand); color: white; }
```

Pattern: Butted pill group, dividing borders. Inactive: transparent, mono. Active: brand bg + white text.

---

### 9. Hover States

No drop shadows or glows. Only: border color, background shade, Y-translate, scale.

```css
.poster:hover             { transform: translateY(-4px); }
.poster:hover .poster-art { border-color: var(--brand); }
.wl-row:hover             { background: var(--panel-2); border-left-color: var(--brand); padding-left: 30px; }
.plat-card:hover          { border-color: var(--brand); transform: translateY(-4px); }
.plat-card:hover .plat-bg { transform: scale(1.08); filter: brightness(0.55); }
```

---

### 10. Empty State

```css
.search-nohits { padding: 80px 0; text-align: center; border-top: 1px dashed var(--rule); }
```

Pattern: Dashed top border + large italic serif copy + mono hint text (muted).

---

### Implementation Checklist

- Poster grid: always 6 col, 14px gap, 2:3 aspect, 4px Y-lift on hover
- Row items: fixed grid columns, background color swap on hover, left border accent on hover, left-padding shift (+10px)
- Eyebrows: colorize `.num` as brand-ink, `.mark` as brand, 11px mono, 0.2em letter-spacing
- All transitions: 0.2–0.4s ease-in-out, no drop shadows, no glows
- KPI blocks: mono label (9–10px faint), serif number (20–72px), vertical or horizontal stack
- `fadeIn` animation on grid items: `animation-delay: ${i * 0.03}s`

---

## Motion

| Keyframe | Duration | Purpose |
|----------|----------|---------|
| `fadeIn` | `0.5s` | Entry — opacity 0→1, translateY 8px→0, cubic-bezier(0.2, 0.8, 0.2, 1) |
| `pulse` | `2s` | Continuous — opacity 1→0.4→1, ease-in-out |
| `mosaicIn` | `1.2s` | Staggered tile entry — opacity 0→1, scale 1.08→1 |
| `mosFloat` | `2s` | YIR poster float — opacity 0→0.35, translateY 30px→0 |
| `barIn` | `1s` | Stats decade bars — height 0→full, cubic-bezier(0.2, 0.8, 0.2, 1) |
| `dnaIn` | `1.5s` | DNA bar fill — width 0→full |
| `pipfill` | `6s` | YIR pip progress — width 0→100%, linear |
| `yirIn` | `0.6s` | YIR slide — opacity 0→1, translateX 40px→0 |

```css
.fade-in { animation: fadeIn 0.5s cubic-bezier(0.2, 0.8, 0.2, 1); }
@keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } }
```

### Transitions (not keyframes)

- Button hover: `all 0.2s`
- Poster hover: `transform 0.3s` (translateY -4px)
- Nav link: `color 0.15s`
- Director row hover: `background 0.2s`

---

## Responsive

Single breakpoint: `@media (max-width: 860px)` (the handoff uses no other).

| Element | Desktop | Mobile |
|---------|---------|--------|
| Nav | flex 3 cols | 2 cols (logo + right) |
| Nav links | visible | `display: none` |
| Container | `0 48px` | `0 20px` |
| Hero | `88vh` clamp | auto, min 600px |
| Hero grid | `1.1fr 1fr` | `1fr` |
| Hero title | clamp 64-112px | `56px` |
| Mood grid | 4 cols | 2 cols |
| Platforms grid | 4 cols | 2 cols |
| Search people | 2 cols | 1 col |
| Watchlist/Library title | `80px` | `48px` |
| Title detail | `1fr 280px` | `1fr` |
| Person layout | `320px 1fr` | `1fr` |
| Person ledger | 4 col | 2 col |
| YIR director slide | `1fr 1fr` | `1fr` |
| YIR top row | 6 cols | 4 cols |
| Mobile bar | `display: none` | `display: grid` 5 cols |
| Body padding bottom | `0` | `64px` (mobile bar space) |
| Footer | 3 col | 1 col |

Routes must reserve `64px` bottom padding on mobile for the 5-tab bar.

---

## Cross-File Conventions

### Borders

- Primary rule: `border-bottom: 1px solid var(--rule)`
- Subtle inner: `border-bottom: 1px solid var(--rule-2)`
- Left accent: `border-left: 2px solid var(--brand)` (watchlist rows, person collabs)
- Card: `border: 1px solid var(--rule)`, hover → `var(--brand)`

### Nav

- Sticky top, z-index 40, grid `auto 1fr auto`, `backdrop-filter: blur(14px)`, padding `18px 48px`
- Border-bottom `1px solid var(--rule)`
- Logo: serif `22px` weight 500, LS `-0.01em`; `<em>` italic `--brand`; sub: mono `9px`, LS `0.3em`, `--ink-faint`
- Nav link: mono `11px`, LS `0.18em`, uppercase; active underline `1px solid var(--brand)` at `bottom: -4px`
- Now chip: border `1px solid var(--rule)`, radius `100px`; `.now-dot` 6px circle, `background: var(--live)`, glow shadow

### Footer

- `grid-template-columns: 1fr 1fr 1fr`, padding `60px 48px 80px`, gap `60px`
- Color `--ink-dim`, size `13px`

---

## Discovery Rules (Watched for Discovery)

Rules confirmed by Dina, 2026-04-19.

| Media type | Hide condition | Rationale |
|------------|---------------|-----------|
| **Movie** | Any diary entry exists for that `titleId` | Rewatch discovery not desired — once logged, it's done |
| **TV show** | `completedShowIds` (from `useTraktProgressContext`) contains the `id` | Diary entries alone are insufficient; a single entry often represents a partial watch. Trakt auto-un-completes shows when new episodes drop, so currently-airing shows re-enter discovery automatically |

### Implementation

- Pure predicate: `shouldHideForDiscovery(item: MediaCard, ctx: WatchedContext): boolean` in `src/lib/watched-filter.ts`
- Context builder: `buildWatchedContext(entries, completedShowIds)` — separates movie diary from TV completion; call once per render/request
- **TV diary entries (`watchedTvIds`) must NOT be used as a hide signal** — the `!watchedTvIds.has()` clause was a bug (removed in this branch)

### Per-surface filter policy

| Surface | Filter applied | Notes |
|---------|---------------|-------|
| Homepage rows (`WatchedCardRow`) | `shouldHideForDiscovery` | Gated on `diaryLoaded && progressLoaded` — shows all until both load |
| Mood recommendations | `shouldHideForDiscovery` | Applied after AI response arrives |
| Roulette pick validation | `shouldHideForDiscovery` | Re-rolls once if pick is hidden; falls back to showing it on second attempt |
| Platform hero (`platform-hero.tsx`) | Flat `watchedIds` (out of scope — not fixed here) | Known deviation; future cleanup |
| Community picks (`community-picks.tsx`) | Flat `watchedIds` (out of scope) | Known deviation; future cleanup |
| Hero banner (`hero-banner.tsx`) | Flat `watchedIds` (out of scope) | Known deviation; future cleanup |

---

## Audit Workflow

No `audit-workflow.md` existed at consolidation time (2026-04-19). Audit methodology is documented in `cohesion-audit-v2-ARCHIVE.md` (§ Methodology). Remediation tiers and per-file work bundles are tracked in `roadmap.md`.

---

## Remaining Work

See [`roadmap.md`](roadmap.md) for the active remediation queue (P0/P1/P2 tiers, branch assignments, status).

---

## Archive

Historical docs preserved with full git history:

- [`canonical-spec-ARCHIVE.md`](canonical-spec-ARCHIVE.md) — original token spec (superseded by this README)
- [`component-patterns-ARCHIVE.md`](component-patterns-ARCHIVE.md) — original patterns doc (merged into README)
- [`cohesion-audit-v2-ARCHIVE.md`](cohesion-audit-v2-ARCHIVE.md) — Tier-0 audit report (historical — 162-file inventory, 142 findings, P0/P1/P2 breakdown)
